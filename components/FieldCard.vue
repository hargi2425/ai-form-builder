<script setup lang="ts">
import type { FormField } from '~/utils/schema'
import { FIELD_META } from '~/utils/fields'

const props = defineProps<{
  field: FormField
  index: number
  total: number
  selected: boolean
}>()

const store = useBuilderStore()
const meta = computed(() => FIELD_META[props.field.type])
</script>

<template>
  <div
    class="card"
    :class="{ selected, half: field.width === 'half' }"
    tabindex="0"
    role="button"
    :aria-pressed="selected"
    :aria-label="`${field.label || 'Untitled field'}, ${meta.label}. Press Enter to edit.`"
    @click="store.select(field.id)"
    @keydown.enter.self.prevent="store.select(field.id)"
  >
    <div class="bar">
      <span class="drag-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
      <span class="type">{{ meta.icon }} {{ meta.label }}</span>
      <code class="key">{{ field.name }}</code>
      <div class="actions" @click.stop>
        <button class="btn btn-ghost btn-icon" type="button" :disabled="index === 0" aria-label="Move up" title="Move up" @click="store.moveField(field.id, -1)">↑</button>
        <button class="btn btn-ghost btn-icon" type="button" :disabled="index === total - 1" aria-label="Move down" title="Move down" @click="store.moveField(field.id, 1)">↓</button>
        <button class="btn btn-ghost btn-icon" type="button" aria-label="Duplicate field" title="Duplicate" @click="store.duplicateField(field.id)">⧉</button>
        <button class="btn btn-ghost btn-icon btn-danger" type="button" aria-label="Delete field" title="Delete" @click="store.removeField(field.id)">✕</button>
      </div>
    </div>
    <!-- Non-interactive mock-up of the real control -->
    <div class="mock" inert>
      <FieldInput :field="field" :model-value="undefined" disabled id-prefix="canvas" />
    </div>
  </div>
</template>

<style scoped>
.card {
  position: relative;
  padding: 10px 14px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  cursor: pointer;
  transition: border-color 0.12s, box-shadow 0.12s;
}
.card:hover { border-color: var(--border-strong); }
.card.selected { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.bar { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; min-height: 30px; }
.drag-handle { cursor: grab; color: var(--subtle); letter-spacing: -2px; font-weight: 700; padding: 2px 4px; user-select: none; }
.type { font-size: 12px; color: var(--muted); font-weight: 500; }
.key {
  font-size: 11px;
  color: var(--subtle);
  background: var(--panel-2);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 0 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 160px;
}
.actions { margin-left: auto; display: flex; gap: 2px; opacity: 0; transition: opacity 0.12s; }
.card:hover .actions,
.card:focus-within .actions,
.card.selected .actions { opacity: 1; }
.mock { pointer-events: none; }

@media (hover: none) { .actions { opacity: 1; } }
</style>
