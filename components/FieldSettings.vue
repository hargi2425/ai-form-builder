<script setup lang="ts">
import draggable from 'vuedraggable'
import type { FieldOption, FieldValidation, FormField } from '~/utils/schema'
import { FIELD_META, makeOption, slugify, uid, uniqueName } from '~/utils/fields'

const store = useBuilderStore()
const field = computed(() => store.selectedField)
const meta = computed(() => (field.value ? FIELD_META[field.value.type] : null))

function set<K extends keyof FormField>(key: K, value: FormField[K]) {
  if (!field.value) return
  store.updateField(field.value.id, { [key]: value } as Partial<FormField>)
}

function setValidation<K extends keyof FieldValidation>(key: K, raw: string, kind: 'int' | 'num' | 'text') {
  if (!field.value) return
  const next: FieldValidation = { ...field.value.validation }
  if (raw.trim() === '') {
    delete next[key]
  }
  else if (kind === 'text') {
    (next[key] as string) = raw
  }
  else {
    const n = kind === 'int' ? Number.parseInt(raw, 10) : Number(raw)
    if (Number.isNaN(n)) return
    ;(next[key] as number) = kind === 'int' ? Math.max(0, n) : n
  }
  store.updateField(field.value.id, { validation: next }, `${field.value.id}:v:${key}`)
}

// The key is auto-derived from the label until the user edits it by hand
const keyTouched = ref(false)
watch(() => store.selectedId, () => { keyTouched.value = false })

function onLabel(value: string) {
  const f = field.value
  if (!f) return
  const patch: Partial<FormField> = { label: value }
  if (!keyTouched.value && f.type !== 'checkbox') {
    const taken = store.fields.filter(x => x.id !== f.id).map(x => x.name)
    patch.name = uniqueName(value || 'field', taken)
  }
  // One coalesced history step for label + key
  store.updateField(f.id, patch, `${f.id}:label`)
}

function onKey(value: string) {
  if (!field.value) return
  keyTouched.value = true
  store.renameField(field.value.id, value || 'field')
}

// ---- Options -------------------------------------------------------------
const optionList = computed<FieldOption[]>({
  get: () => field.value?.options ?? [],
  set: next => set('options', next),
})

function updateOption(index: number, label: string) {
  if (!field.value?.options) return
  const options = field.value.options.map((o, i) => (i === index ? { ...o, label, value: slugify(label) || o.value } : o))
  store.updateField(field.value.id, { options }, `${field.value.id}:opt:${index}`)
}

function addOption() {
  const options = field.value?.options ?? []
  set('options', [...options, makeOption(`Option ${options.length + 1}`)])
}

function removeOption(index: number) {
  if (!field.value?.options) return
  set('options', field.value.options.filter((_, i) => i !== index))
}

/** Paste one option per line */
const bulkOpen = ref(false)
const bulkText = ref('')
function openBulk() {
  bulkText.value = (field.value?.options ?? []).map(o => o.label).join('\n')
  bulkOpen.value = true
}
function applyBulk() {
  const labels = bulkText.value.split('\n').map(s => s.trim()).filter(Boolean)
  set('options', labels.map(l => ({ id: uid('o'), label: l, value: slugify(l) })))
  bulkOpen.value = false
}

const duplicateValues = computed(() => {
  const vals = (field.value?.options ?? []).map(o => o.value)
  return vals.some((v, i) => vals.indexOf(v) !== i)
})

const patternError = computed(() => {
  const p = field.value?.validation.pattern
  if (!p) return null
  try {
    new RegExp(p)
    return null
  }
  catch {
    return 'This is not a valid regular expression'
  }
})

const rangeError = computed(() => {
  const v = field.value?.validation
  if (!v) return null
  if (v.min !== undefined && v.max !== undefined && v.min > v.max) return 'Minimum is greater than maximum'
  if (v.minLength !== undefined && v.maxLength !== undefined && v.minLength > v.maxLength) return 'Min length is greater than max length'
  return null
})

const num = (v: number | undefined) => (v === undefined ? '' : String(v))
</script>

<template>
  <aside class="settings" aria-label="Settings">
    <!-- Form-level settings when no field is selected -->
    <template v-if="!field">
      <h2 class="title">Form settings</h2>
      <div class="row">
        <label class="label" for="form-title">Title</label>
        <input id="form-title" class="input" :value="store.schema.title" @input="store.updateForm({ title: ($event.target as HTMLInputElement).value })">
      </div>
      <div class="row">
        <label class="label" for="form-desc">Description</label>
        <textarea id="form-desc" class="textarea" rows="3" :value="store.schema.description" @input="store.updateForm({ description: ($event.target as HTMLTextAreaElement).value })" />
      </div>
      <div class="row">
        <label class="label" for="form-submit">Submit button text</label>
        <input id="form-submit" class="input" :value="store.schema.submitLabel" @input="store.updateForm({ submitLabel: ($event.target as HTMLInputElement).value })">
      </div>
      <p class="muted">Select a field on the form to edit it.</p>
    </template>

    <template v-else-if="meta">
      <div class="head">
        <h2 class="title">{{ meta.icon }} {{ meta.label }}</h2>
        <button class="btn btn-ghost btn-sm" type="button" @click="store.select(null)">Form settings</button>
      </div>

      <div class="row">
        <label class="label" for="f-label">Label</label>
        <input id="f-label" class="input" :value="field.label" @input="onLabel(($event.target as HTMLInputElement).value)">
      </div>

      <div class="row">
        <label class="label" for="f-key">Field key</label>
        <input id="f-key" class="input mono" :value="field.name" spellcheck="false" @change="onKey(($event.target as HTMLInputElement).value)">
        <p class="help">Used as the property name in submitted data. Kept unique automatically.</p>
      </div>

      <div v-if="meta.supports.placeholder" class="row">
        <label class="label" for="f-ph">Placeholder</label>
        <input id="f-ph" class="input" :value="field.placeholder ?? ''" @input="set('placeholder', ($event.target as HTMLInputElement).value)">
      </div>

      <div class="row">
        <label class="label" for="f-help">Help text</label>
        <input id="f-help" class="input" :value="field.helpText ?? ''" @input="set('helpText', ($event.target as HTMLInputElement).value || undefined)">
      </div>

      <div class="row inline">
        <label class="check">
          <input type="checkbox" :checked="field.required" @change="set('required', ($event.target as HTMLInputElement).checked)">
          <span>Required</span>
        </label>
        <div class="seg" role="group" aria-label="Width">
          <button type="button" :class="{ on: field.width === 'full' }" :aria-pressed="field.width === 'full'" @click="set('width', 'full')">Full</button>
          <button type="button" :class="{ on: field.width === 'half' }" :aria-pressed="field.width === 'half'" @click="set('width', 'half')">Half</button>
        </div>
      </div>

      <!-- Options for select / radio / checkbox group -->
      <section v-if="meta.supports.options" class="block">
        <div class="block-head">
          <h3 class="block-title">Options</h3>
          <button class="btn btn-ghost btn-sm" type="button" @click="bulkOpen ? (bulkOpen = false) : openBulk()">{{ bulkOpen ? 'Cancel' : 'Bulk edit' }}</button>
        </div>

        <div v-if="bulkOpen">
          <textarea v-model="bulkText" class="textarea" rows="6" aria-label="One option per line" />
          <p class="help">One option per line.</p>
          <button class="btn btn-primary btn-sm" type="button" @click="applyBulk">Apply</button>
        </div>

        <template v-else>
          <draggable v-model="optionList" item-key="id" handle=".opt-handle" tag="ul" class="opts" :animation="140">
            <template #item="{ element, index }">
              <li class="opt">
                <span class="opt-handle" aria-hidden="true" title="Drag to reorder">⋮⋮</span>
                <input class="input" :value="element.label" :aria-label="`Option ${index + 1}`" @input="updateOption(index, ($event.target as HTMLInputElement).value)">
                <button class="btn btn-ghost btn-icon btn-danger" type="button" :disabled="optionList.length <= 1" :aria-label="`Remove option ${index + 1}`" @click="removeOption(index)">✕</button>
              </li>
            </template>
          </draggable>
          <button class="btn btn-sm" type="button" @click="addOption">+ Add option</button>
          <p v-if="duplicateValues" class="error">Two options have the same value. Make each label unique.</p>
        </template>
      </section>

      <!-- Validation -->
      <section v-if="meta.supports.length || meta.supports.range || meta.supports.pattern || meta.supports.accept" class="block">
        <h3 class="block-title">Validation</h3>

        <div v-if="meta.supports.length" class="grid2">
          <div>
            <label class="label" for="v-minl">Min length</label>
            <input id="v-minl" class="input" type="number" min="0" :value="num(field.validation.minLength)" @input="setValidation('minLength', ($event.target as HTMLInputElement).value, 'int')">
          </div>
          <div>
            <label class="label" for="v-maxl">Max length</label>
            <input id="v-maxl" class="input" type="number" min="1" :value="num(field.validation.maxLength)" @input="setValidation('maxLength', ($event.target as HTMLInputElement).value, 'int')">
          </div>
        </div>

        <div v-if="meta.supports.range" class="grid2">
          <div>
            <label class="label" for="v-min">Minimum</label>
            <input id="v-min" class="input" type="number" :value="num(field.validation.min)" @input="setValidation('min', ($event.target as HTMLInputElement).value, 'num')">
          </div>
          <div>
            <label class="label" for="v-max">Maximum</label>
            <input id="v-max" class="input" type="number" :value="num(field.validation.max)" @input="setValidation('max', ($event.target as HTMLInputElement).value, 'num')">
          </div>
        </div>
        <p v-if="rangeError" class="error">{{ rangeError }}</p>

        <template v-if="meta.supports.pattern">
          <div class="row">
            <label class="label" for="v-pat">Pattern (regex)</label>
            <input id="v-pat" class="input mono" spellcheck="false" placeholder="e.g. ^[A-Z]{5}[0-9]{4}[A-Z]$" :value="field.validation.pattern ?? ''" :aria-invalid="!!patternError" @input="setValidation('pattern', ($event.target as HTMLInputElement).value, 'text')">
            <p v-if="patternError" class="error">{{ patternError }}</p>
          </div>
          <div v-if="field.validation.pattern" class="row">
            <label class="label" for="v-patmsg">Error message</label>
            <input id="v-patmsg" class="input" placeholder="Invalid format" :value="field.validation.patternMessage ?? ''" @input="setValidation('patternMessage', ($event.target as HTMLInputElement).value, 'text')">
          </div>
        </template>

        <div v-if="meta.supports.accept" class="row">
          <label class="label" for="v-acc">Allowed file types</label>
          <input id="v-acc" class="input mono" placeholder=".pdf,.docx,image/*" :value="field.validation.accept ?? ''" @input="setValidation('accept', ($event.target as HTMLInputElement).value, 'text')">
        </div>
      </section>

      <div class="danger-zone">
        <button class="btn btn-sm" type="button" @click="store.duplicateField(field.id)">Duplicate</button>
        <button class="btn btn-sm btn-danger" type="button" @click="store.removeField(field.id)">Delete field</button>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.settings { padding: 16px; overflow-y: auto; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
.title { font-size: 14px; font-weight: 700; }
.settings > .title { margin-bottom: 14px; }
.row { margin-bottom: 14px; }
.row.inline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.muted { color: var(--muted); font-size: 13px; }
.mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 13px; }

.seg { display: inline-flex; border: 1px solid var(--border-strong); border-radius: var(--radius-sm); overflow: hidden; }
.seg button {
  border: 0;
  background: var(--panel);
  color: var(--muted);
  font: inherit;
  font-size: 13px;
  padding: 5px 12px;
  cursor: pointer;
}
.seg button + button { border-left: 1px solid var(--border-strong); }
.seg button.on { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

.block { border-top: 1px solid var(--border); padding-top: 14px; margin-top: 4px; margin-bottom: 14px; }
.block-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.block-title { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--subtle); margin-bottom: 8px; }
.block-head .block-title { margin-bottom: 0; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }

.opts { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 6px; }
.opt { display: flex; align-items: center; gap: 6px; }
.opt-handle { cursor: grab; color: var(--subtle); letter-spacing: -2px; font-weight: 700; user-select: none; padding: 0 2px; }

.danger-zone { display: flex; gap: 8px; border-top: 1px solid var(--border); padding-top: 14px; }
</style>
