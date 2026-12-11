<script setup lang="ts">
import type { FormSchema } from '~/utils/schema'
import { initialValue } from '~/utils/fields'
import { validateAll, validateField } from '~/utils/validate'

/** A fully working form rendered from the schema: real inputs, validation and submit. */
const props = defineProps<{ schema: FormSchema }>()

const values = ref<Record<string, unknown>>({})
const errors = ref<Record<string, string>>({})
const touched = ref<Record<string, boolean>>({})
const submitted = ref<Record<string, unknown> | null>(null)

function reset() {
  const next: Record<string, unknown> = {}
  for (const f of props.schema.fields) next[f.name] = initialValue(f)
  values.value = next
  errors.value = {}
  touched.value = {}
  submitted.value = null
}

// Reset whenever the field structure changes (keys or types)
watch(() => props.schema.fields.map(f => `${f.name}:${f.type}`).join('|'), reset, { immediate: true })

function onBlur(name: string) {
  touched.value[name] = true
  const field = props.schema.fields.find(f => f.name === name)
  if (!field) return
  const err = validateField(field, values.value[name])
  if (err) errors.value[name] = err
  else delete errors.value[name]
}

function onInput(name: string, value: unknown) {
  values.value[name] = value
  // Once a field has been touched, re-validate as the user types
  if (touched.value[name]) onBlur(name)
}

const formEl = ref<HTMLFormElement>()

function onSubmit() {
  errors.value = validateAll(props.schema.fields, values.value)
  for (const f of props.schema.fields) touched.value[f.name] = true
  const firstError = props.schema.fields.find(f => errors.value[f.name])
  if (firstError) {
    // Move focus to the first invalid field for keyboard and screen-reader users
    nextTick(() => {
      const el = formEl.value?.querySelector<HTMLElement>(`[name="${firstError.name}"], [name="preview-${firstError.name}"]`)
      el?.focus()
    })
    return
  }
  // Files can't be JSON-serialised, so show their metadata instead
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values.value)) {
    out[k] = v instanceof File ? { name: v.name, size: v.size, type: v.type } : v
  }
  submitted.value = out
}

const errorCount = computed(() => Object.keys(errors.value).length)
</script>

<template>
  <div class="preview">
    <form ref="formEl" class="sheet" novalidate @submit.prevent="onSubmit">
      <h1 class="form-title">{{ schema.title || 'Untitled form' }}</h1>
      <p v-if="schema.description" class="form-desc">{{ schema.description }}</p>

      <p v-if="errorCount > 0 && Object.keys(touched).length" class="summary" role="alert">
        Please fix {{ errorCount }} {{ errorCount === 1 ? 'field' : 'fields' }} before submitting.
      </p>

      <div v-if="schema.fields.length" class="fields">
        <div v-for="f in schema.fields" :key="f.id" class="cell" :class="{ half: f.width === 'half' }">
          <FieldInput
            :field="f"
            :model-value="values[f.name]"
            :error="errors[f.name]"
            id-prefix="preview"
            @update:model-value="onInput(f.name, $event)"
            @blur="onBlur(f.name)"
          />
        </div>
      </div>
      <p v-else class="empty">Add some fields in the editor to preview them here.</p>

      <div class="actions">
        <button class="btn btn-primary" type="submit" :disabled="!schema.fields.length">{{ schema.submitLabel || 'Submit' }}</button>
        <button class="btn btn-ghost" type="button" @click="reset">Reset</button>
      </div>

      <div v-if="submitted" class="result" role="status">
        <div class="result-head">
          <strong>✓ Form is valid. This is the data it would submit:</strong>
          <button class="btn btn-ghost btn-sm" type="button" @click="submitted = null">Close</button>
        </div>
        <pre>{{ JSON.stringify(submitted, null, 2) }}</pre>
      </div>
    </form>
  </div>
</template>

<style scoped>
.preview { overflow-y: auto; padding: 28px 24px 80px; }
.sheet {
  max-width: 720px;
  margin: 0 auto;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow);
  padding: 28px;
}
.form-title { font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
.form-desc { color: var(--muted); margin-top: 4px; }
.summary {
  margin-top: 16px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  font-weight: 500;
}
.fields { display: flex; flex-wrap: wrap; gap: 18px 16px; margin-top: 22px; }
.cell { flex: 1 1 100%; min-width: 0; }
.cell.half { flex: 1 1 calc(50% - 8px); min-width: 220px; }
.empty { color: var(--muted); margin-top: 20px; }
.actions { display: flex; gap: 8px; margin-top: 24px; }
.result {
  margin-top: 20px;
  border: 1px solid var(--success);
  background: var(--success-soft);
  border-radius: var(--radius);
  padding: 12px 14px;
}
.result-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--success); }
.result pre {
  margin: 10px 0 0;
  font-size: 12.5px;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--text);
}
@media (max-width: 900px) {
  .preview { padding: 16px 12px 40px; }
  .sheet { padding: 18px; }
}
</style>
