<script setup lang="ts">
import { parseFormSchema } from '~/utils/schema'
import { generateVueSfc } from '~/utils/codegen'

const open = defineModel<boolean>({ required: true })
const store = useBuilderStore()

const tab = ref<'json' | 'vue' | 'import'>('json')
const json = computed(() => JSON.stringify(store.schema, null, 2))
const vue = computed(() => generateVueSfc(store.schema))
const current = computed(() => (tab.value === 'vue' ? vue.value : json.value))

const copied = ref(false)
async function copy() {
  await navigator.clipboard.writeText(current.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

function download() {
  const isVue = tab.value === 'vue'
  const name = (store.schema.title || 'form').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'form'
  const blob = new Blob([current.value], { type: isVue ? 'text/plain' : 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = isVue ? `${name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())}Form.vue` : `${name.toLowerCase()}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

// ---- Import ----------------------------------------------------------------
const importText = ref('')
const importErrors = ref<string[]>([])

function doImport() {
  importErrors.value = []
  let data: unknown
  try {
    data = JSON.parse(importText.value)
  }
  catch {
    importErrors.value = ['That is not valid JSON.']
    return
  }
  const parsed = parseFormSchema(data)
  if (!parsed.ok) {
    importErrors.value = parsed.errors
    return
  }
  store.loadSchema(parsed.schema)
  importText.value = ''
  open.value = false
}

async function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) importText.value = await file.text()
}

// ---- Dialog behaviour: Esc closes, focus returns -------------------------------
const dialog = ref<HTMLDialogElement>()
watch(open, (v) => {
  if (v) dialog.value?.showModal()
  else dialog.value?.close()
})
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="export-title" @close="open = false" @click.self="open = false">
    <div class="inner">
      <header class="head">
        <h2 id="export-title">Export / import</h2>
        <button class="btn btn-ghost btn-icon" type="button" aria-label="Close" @click="open = false">✕</button>
      </header>

      <div class="tabs" role="tablist">
        <button role="tab" type="button" :aria-selected="tab === 'json'" :class="{ on: tab === 'json' }" @click="tab = 'json'">JSON schema</button>
        <button role="tab" type="button" :aria-selected="tab === 'vue'" :class="{ on: tab === 'vue' }" @click="tab = 'vue'">Vue component</button>
        <button role="tab" type="button" :aria-selected="tab === 'import'" :class="{ on: tab === 'import' }" @click="tab = 'import'">Import JSON</button>
      </div>

      <template v-if="tab !== 'import'">
        <p class="note">
          {{ tab === 'json'
            ? 'The schema is the single source of truth. Save it, version it, or render it with your own renderer.'
            : 'A standalone Vue 3 single-file component with validation. No dependencies.' }}
        </p>
        <pre class="code" tabindex="0"><code>{{ current }}</code></pre>
        <div class="actions">
          <button class="btn btn-primary" type="button" @click="copy">{{ copied ? 'Copied ✓' : 'Copy' }}</button>
          <button class="btn" type="button" @click="download">Download</button>
        </div>
      </template>

      <template v-else>
        <p class="note">Paste a schema exported from this builder. It is validated before loading, and you can undo the import.</p>
        <input type="file" accept=".json,application/json" class="file" @change="onFile">
        <textarea v-model="importText" class="textarea code-input" rows="12" placeholder="{ &quot;version&quot;: 1, ... }" aria-label="Schema JSON" />
        <ul v-if="importErrors.length" class="errors" role="alert">
          <li v-for="e in importErrors" :key="e">{{ e }}</li>
        </ul>
        <div class="actions">
          <button class="btn btn-primary" type="button" :disabled="!importText.trim()" @click="doImport">Load form</button>
        </div>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(760px, calc(100vw - 32px));
  max-height: calc(100vh - 48px);
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--panel);
  color: var(--text);
  box-shadow: var(--shadow-lg);
}
.dialog::backdrop { background: rgba(10, 12, 20, 0.45); }
.inner { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 12px; max-height: calc(100vh - 50px); }
.head { display: flex; align-items: center; justify-content: space-between; }
.head h2 { font-size: 16px; }
.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border); }
.tabs button {
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-weight: 500;
  padding: 8px 10px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  cursor: pointer;
}
.tabs button.on { color: var(--accent); border-bottom-color: var(--accent); }
.note { color: var(--muted); font-size: 13px; }
.code {
  margin: 0;
  flex: 1;
  min-height: 200px;
  overflow: auto;
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px;
  font-size: 12.5px;
  line-height: 1.55;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
}
.code-input { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12.5px; }
.actions { display: flex; gap: 8px; }
.errors { margin: 0; padding-left: 18px; color: var(--danger); font-size: 13px; }
</style>
