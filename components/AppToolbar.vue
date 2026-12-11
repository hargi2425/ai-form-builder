<script setup lang="ts">
import { TEMPLATES } from '~/utils/templates'

const store = useBuilderStore()
const exportOpen = ref(false)

const isMac = computed(() => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform))
const mod = computed(() => (isMac.value ? '⌘' : 'Ctrl'))

const savedLabel = computed(() => (store.savedAt ? 'Saved in this browser' : ''))

function onTemplate(e: Event) {
  const select = e.target as HTMLSelectElement
  const tpl = TEMPLATES.find(t => t.id === select.value)
  select.value = ''
  if (!tpl) return
  if (store.fields.length && !confirm('Replace the current form with this template? You can undo this.')) return
  store.loadSchema(tpl.make())
}

function onClear() {
  if (!store.fields.length) return
  if (confirm('Remove all fields? You can undo this.')) store.clearForm()
}
</script>

<template>
  <header class="toolbar">
    <div class="brand">
      <span class="logo" aria-hidden="true">◆</span>
      <span class="name">AI Form Builder</span>
    </div>

    <div class="mode seg" role="group" aria-label="View">
      <button type="button" :class="{ on: store.mode === 'edit' }" :aria-pressed="store.mode === 'edit'" @click="store.mode = 'edit'">Edit</button>
      <button type="button" :class="{ on: store.mode === 'preview' }" :aria-pressed="store.mode === 'preview'" @click="store.mode = 'preview'">Preview</button>
    </div>

    <div class="right">
      <span class="saved" aria-live="polite">{{ savedLabel }}</span>
      <button class="btn btn-ghost btn-icon" type="button" :disabled="!store.canUndo" :title="`Undo (${mod}+Z)`" aria-label="Undo" @click="store.undo()">↶</button>
      <button class="btn btn-ghost btn-icon" type="button" :disabled="!store.canRedo" :title="`Redo (${mod}+Shift+Z)`" aria-label="Redo" @click="store.redo()">↷</button>
      <select class="select tpl" aria-label="Load a template" @change="onTemplate">
        <option value="">Templates…</option>
        <option v-for="t in TEMPLATES" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
      <button class="btn btn-ghost hide-sm" type="button" :disabled="!store.fields.length" @click="onClear">Clear</button>
      <button class="btn btn-primary" type="button" @click="exportOpen = true">Export</button>
    </div>

    <ExportDialog v-model="exportOpen" />
  </header>
</template>

<style scoped>
.toolbar {
  height: var(--header-h);
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  background: var(--panel);
  border-bottom: 1px solid var(--border);
}
.brand { display: flex; align-items: center; gap: 8px; font-weight: 700; }
.logo { color: var(--accent); font-size: 18px; }
.seg { display: inline-flex; border: 1px solid var(--border-strong); border-radius: var(--radius-sm); overflow: hidden; }
.seg button { border: 0; background: var(--panel); color: var(--muted); font: inherit; font-weight: 500; padding: 6px 14px; cursor: pointer; }
.seg button + button { border-left: 1px solid var(--border-strong); }
.seg button.on { background: var(--accent-soft); color: var(--accent); }
.right { margin-left: auto; display: flex; align-items: center; gap: 6px; }
.saved { color: var(--subtle); font-size: 12px; margin-right: 6px; }
.tpl { width: auto; height: 34px; }

@media (max-width: 900px) {
  .toolbar { gap: 8px; padding: 0 10px; }
  .name, .saved, .hide-sm { display: none; }
}
</style>
