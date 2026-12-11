import { defineStore } from 'pinia'
import type { FieldType, FormField, FormSchema } from '~/utils/schema'
import { parseFormSchema } from '~/utils/schema'
import { createField, emptySchema, uid, uniqueName } from '~/utils/fields'

const STORAGE_KEY = 'ai-form-builder:draft'
const HISTORY_LIMIT = 100
/** Consecutive edits to the same property within this window become one undo step (e.g. typing a label) */
const COALESCE_MS = 800

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

export const useBuilderStore = defineStore('builder', () => {
  const schema = ref<FormSchema>(emptySchema())
  const selectedId = ref<string | null>(null)
  const mode = ref<'edit' | 'preview'>('edit')

  // ---- Undo / redo: snapshot-based history -------------------------------
  const past = ref<string[]>([])
  const future = ref<string[]>([])
  let lastKey: string | null = null
  let lastAt = 0

  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)

  /** Every change goes through commit() so it can be undone. */
  function commit(mutate: (s: FormSchema) => void, coalesceKey?: string) {
    const now = Date.now()
    const coalesce = coalesceKey && coalesceKey === lastKey && now - lastAt < COALESCE_MS
    if (!coalesce) {
      past.value.push(JSON.stringify(schema.value))
      if (past.value.length > HISTORY_LIMIT) past.value.shift()
    }
    future.value = []
    lastKey = coalesceKey ?? null
    lastAt = now
    mutate(schema.value)
  }

  function restore(snapshot: string) {
    schema.value = JSON.parse(snapshot)
    if (selectedId.value && !schema.value.fields.some(f => f.id === selectedId.value)) selectedId.value = null
    lastKey = null
  }

  function undo() {
    const prev = past.value.pop()
    if (!prev) return
    future.value.push(JSON.stringify(schema.value))
    restore(prev)
  }

  function redo() {
    const next = future.value.pop()
    if (!next) return
    past.value.push(JSON.stringify(schema.value))
    restore(next)
  }

  // ---- Getters ------------------------------------------------------------
  const fields = computed(() => schema.value.fields)
  const selectedField = computed(() => schema.value.fields.find(f => f.id === selectedId.value) ?? null)

  // ---- Field actions ------------------------------------------------------
  function addField(type: FieldType, index?: number) {
    const field = createField(type, schema.value.fields)
    commit((s) => {
      const at = index ?? s.fields.length
      s.fields.splice(at, 0, field)
    })
    selectedId.value = field.id
    return field
  }

  /** Called by the drag-and-drop canvas with the reordered / extended list */
  function setFields(next: FormField[]) {
    const known = new Set(schema.value.fields.map(f => f.id))
    const added = next.find(f => !known.has(f.id))
    commit((s) => {
      s.fields = next
    })
    if (added) selectedId.value = added.id
  }

  function updateField(id: string, patch: Partial<FormField>, coalesceKey?: string) {
    commit((s) => {
      const f = s.fields.find(x => x.id === id)
      if (!f) return
      Object.assign(f, patch)
    }, coalesceKey ?? `${id}:${Object.keys(patch).join(',')}`)
  }

  /** Rename a field's key, keeping keys unique and URL/JSON safe */
  function renameField(id: string, raw: string) {
    const taken = schema.value.fields.filter(f => f.id !== id).map(f => f.name)
    updateField(id, { name: uniqueName(raw, taken) }, `${id}:name`)
  }

  function duplicateField(id: string) {
    const i = schema.value.fields.findIndex(f => f.id === id)
    if (i < 0) return
    const copy = clone(schema.value.fields[i])
    copy.id = uid()
    copy.label = `${copy.label} (copy)`
    copy.name = uniqueName(copy.name, schema.value.fields.map(f => f.name))
    copy.options = copy.options?.map(o => ({ ...o, id: uid('o') }))
    commit(s => s.fields.splice(i + 1, 0, copy))
    selectedId.value = copy.id
  }

  function removeField(id: string) {
    const i = schema.value.fields.findIndex(f => f.id === id)
    if (i < 0) return
    commit(s => s.fields.splice(i, 1))
    if (selectedId.value === id) {
      const next = schema.value.fields[i] ?? schema.value.fields[i - 1]
      selectedId.value = next?.id ?? null
    }
  }

  function moveField(id: string, delta: -1 | 1) {
    const i = schema.value.fields.findIndex(f => f.id === id)
    const j = i + delta
    if (i < 0 || j < 0 || j >= schema.value.fields.length) return
    commit((s) => {
      const [f] = s.fields.splice(i, 1)
      s.fields.splice(j, 0, f)
    })
  }

  function updateForm(patch: Partial<Pick<FormSchema, 'title' | 'description' | 'submitLabel'>>) {
    commit(s => Object.assign(s, patch), `form:${Object.keys(patch).join(',')}`)
  }

  /** Replace the whole form (template, import, and later AI output) */
  function loadSchema(next: FormSchema) {
    commit((s) => {
      Object.assign(s, clone(next))
    })
    selectedId.value = null
  }

  function clearForm() {
    loadSchema(emptySchema())
  }

  function select(id: string | null) {
    selectedId.value = id
  }

  // ---- Persistence (client only) -----------------------------------------
  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = parseFormSchema(JSON.parse(raw))
      if (parsed.ok) schema.value = parsed.schema
    }
    catch {
      // Corrupt draft: start fresh
    }
  }

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  const savedAt = ref<number | null>(null)
  watch(schema, () => {
    if (import.meta.server) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(schema.value))
      savedAt.value = Date.now()
    }, 400)
  }, { deep: true })

  return {
    schema, fields, selectedId, selectedField, mode, savedAt,
    canUndo, canRedo, undo, redo,
    addField, setFields, updateField, renameField, duplicateField, removeField, moveField,
    updateForm, loadSchema, clearForm, select, loadDraft,
  }
})
