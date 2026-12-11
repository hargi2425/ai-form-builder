<script setup lang="ts">
import { PROMPT_MAX } from '~/utils/ai'
import { parseFormSchema } from '~/utils/schema'
import type { FormSchema } from '~/utils/schema'

const store = useBuilderStore()

const prompt = ref('')
const loading = ref(false)
const error = ref('')
const done = ref('')

/** "edit" changes the current form; "new" replaces it */
const editing = computed(() => store.fields.length > 0)

const EXAMPLES_NEW = [
  'Job application for a frontend developer with resume upload',
  'Hotel booking enquiry with dates, guests and room type',
  'Customer feedback survey for a SaaS product',
  'Doctor appointment booking form',
]
const EXAMPLES_EDIT = [
  'Make phone required',
  'Add a company name field after email',
  'Remove the date field',
  'Translate the form into Hindi',
]
const examples = computed(() => (editing.value ? EXAMPLES_EDIT : EXAMPLES_NEW))

let controller: AbortController | null = null

async function run(replace = false) {
  const text = prompt.value.trim()
  if (text.length < 3 || loading.value) return
  loading.value = true
  error.value = ''
  done.value = ''
  controller = new AbortController()
  try {
    const res = await $fetch<{ schema: FormSchema }>('/api/generate', {
      method: 'POST',
      body: { prompt: text, current: editing.value && !replace ? store.schema : undefined },
      signal: controller.signal,
    })
    // Never trust the network: validate again before touching the editor
    const parsed = parseFormSchema(res.schema)
    if (!parsed.ok) throw new Error('The AI returned a form that could not be loaded.')
    const wasEditing = editing.value && !replace
    store.loadSchema(parsed.schema)
    store.mode = 'edit'
    done.value = wasEditing ? 'Form updated. Press Undo to revert.' : `Created ${parsed.schema.fields.length} fields. Press Undo to revert.`
    prompt.value = ''
  }
  catch (e: unknown) {
    if ((e as Error)?.name === 'AbortError') return
    const data = (e as { data?: { data?: { message?: string } } })?.data
    error.value = data?.data?.message || (e as Error)?.message || 'Something went wrong. Please try again.'
  }
  finally {
    loading.value = false
    controller = null
  }
}

function cancel() {
  controller?.abort()
  loading.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    run()
  }
}
</script>

<template>
  <section class="ai" aria-labelledby="ai-title">
    <div class="head">
      <h2 id="ai-title" class="title"><span aria-hidden="true">✦</span> {{ editing ? 'Edit with AI' : 'Generate with AI' }}</h2>
      <span class="badge">Gemini</span>
    </div>

    <label class="sr-only" for="ai-prompt">{{ editing ? 'Describe a change to the form' : 'Describe the form you want' }}</label>
    <textarea
      id="ai-prompt"
      v-model="prompt"
      class="textarea"
      rows="3"
      :maxlength="PROMPT_MAX"
      :placeholder="editing ? 'e.g. Add a company field and make phone required' : 'e.g. A job application form for a frontend developer with resume upload'"
      :disabled="loading"
      @keydown="onKeydown"
    />

    <div class="chips" aria-label="Examples">
      <button v-for="ex in examples" :key="ex" type="button" class="chip" :disabled="loading" @click="prompt = ex">{{ ex }}</button>
    </div>

    <div class="actions">
      <button v-if="!loading" class="btn btn-primary" type="button" :disabled="prompt.trim().length < 3" @click="run()">
        {{ editing ? 'Apply change' : 'Generate form' }}
      </button>
      <button v-else class="btn" type="button" @click="cancel">
        <span class="spinner" aria-hidden="true" /> Cancel
      </button>
      <button v-if="editing && !loading" class="btn btn-ghost btn-sm" type="button" :disabled="prompt.trim().length < 3" title="Ignore the current form and create a new one" @click="run(true)">
        New form instead
      </button>
      <span class="count">{{ prompt.length }}/{{ PROMPT_MAX }}</span>
    </div>

    <p class="status" role="status" aria-live="polite">
      <span v-if="loading">{{ editing ? 'Updating your form…' : 'Designing your form…' }}</span>
      <span v-else-if="done" class="ok">✓ {{ done }}</span>
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.ai { padding: 14px 16px 10px; }
.head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.title { font-size: 14px; font-weight: 700; }
.title span { color: var(--accent); }
.badge { font-size: 11px; color: var(--muted); border: 1px solid var(--border-strong); border-radius: 999px; padding: 0 8px; }
.textarea { min-height: 72px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 10px; }
.chip {
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  border-radius: 999px;
  padding: 3px 10px;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
}
.chip:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.count { margin-left: auto; color: var(--subtle); font-size: 11.5px; }
.status { min-height: 18px; margin-top: 6px; font-size: 12.5px; color: var(--muted); }
.ok { color: var(--success); }
.spinner {
  width: 12px;
  height: 12px;
  border: 2px solid var(--border-strong);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
