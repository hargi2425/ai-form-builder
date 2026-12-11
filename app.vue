<script setup lang="ts">
const store = useBuilderStore()

onMounted(() => {
  store.loadDraft()
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

function isTyping(el: EventTarget | null) {
  const t = el as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}

function onKeydown(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey
  if (mod && e.key.toLowerCase() === 'z') {
    // Let the browser handle undo inside a text box
    if (isTyping(e.target)) return
    e.preventDefault()
    if (e.shiftKey) store.redo()
    else store.undo()
    return
  }
  if (mod && e.key.toLowerCase() === 'y') {
    if (isTyping(e.target)) return
    e.preventDefault()
    store.redo()
    return
  }
  if (store.mode !== 'edit' || isTyping(e.target) || !store.selectedId) return
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    store.removeField(store.selectedId)
  }
  else if (e.key === 'Escape') {
    store.select(null)
  }
  else if (e.altKey && e.key === 'ArrowUp') {
    e.preventDefault()
    store.moveField(store.selectedId, -1)
  }
  else if (e.altKey && e.key === 'ArrowDown') {
    e.preventDefault()
    store.moveField(store.selectedId, 1)
  }
}
</script>

<template>
  <div class="app">
    <AppToolbar />
    <main v-if="store.mode === 'edit'" class="workspace">
      <FieldPalette class="col left" />
      <BuilderCanvas class="col center" />
      <FieldSettings class="col right" />
    </main>
    <main v-else class="workspace single">
      <FormPreview :schema="store.schema" />
    </main>
  </div>
</template>

<style>
.app { height: 100vh; display: flex; flex-direction: column; }
.workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr) 320px;
}
.workspace.single { display: block; overflow-y: auto; }
.workspace.single > .preview { height: 100%; }
.col { min-height: 0; }
.col.left { background: var(--panel); border-right: 1px solid var(--border); }
.col.right { background: var(--panel); border-left: 1px solid var(--border); }

@media (max-width: 1100px) {
  .workspace { grid-template-columns: 200px minmax(0, 1fr) 280px; }
}
@media (max-width: 900px) {
  .app { height: auto; min-height: 100vh; }
  .workspace { display: flex; flex-direction: column; }
  .col.left { border-right: 0; border-bottom: 1px solid var(--border); }
  .col.right { border-left: 0; border-top: 1px solid var(--border); }
}
</style>
