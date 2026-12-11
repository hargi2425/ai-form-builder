<script setup lang="ts">
import draggable from 'vuedraggable'
import type { FieldType, FormField } from '~/utils/schema'
import { FIELD_GROUPS, FIELD_META, createField } from '~/utils/fields'

const store = useBuilderStore()

const groups = FIELD_GROUPS.map(g => ({
  name: g,
  items: Object.values(FIELD_META).filter(m => m.group === g),
}))

/** Dragging a palette item into the canvas creates a brand-new field */
function cloneField(item: { type: FieldType }): FormField {
  return createField(item.type, store.fields)
}
</script>

<template>
  <aside class="palette" aria-label="Field types">
    <h2 class="title">Add fields</h2>
    <p class="hint">Click to add, or drag onto the form.</p>

    <section v-for="g in groups" :key="g.name" class="group">
      <h3 class="group-name">{{ g.name }}</h3>
      <draggable
        :list="g.items"
        :group="{ name: 'fields', pull: 'clone', put: false }"
        :clone="cloneField"
        :sort="false"
        item-key="type"
        tag="ul"
        class="items"
      >
        <template #item="{ element }">
          <li>
            <button type="button" class="item" @click="store.addField(element.type)">
              <span class="icon" aria-hidden="true">{{ element.icon }}</span>
              <span>{{ element.label }}</span>
            </button>
          </li>
        </template>
      </draggable>
    </section>
  </aside>
</template>

<style scoped>
.palette { padding: 16px; overflow-y: auto; }
.title { font-size: 13px; font-weight: 700; }
.hint { color: var(--muted); font-size: 12.5px; margin: 2px 0 14px; }
.group { margin-bottom: 16px; }
.group-name {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--subtle);
  margin-bottom: 6px;
}
.items { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--panel);
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: grab;
  transition: border-color 0.12s, background 0.12s;
}
.item:hover { border-color: var(--accent); background: var(--accent-soft); }
.icon {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: var(--panel-2);
  border: 1px solid var(--border);
  font-size: 12px;
  font-weight: 700;
  color: var(--accent);
  flex-shrink: 0;
}

@media (max-width: 900px) {
  .palette { padding: 12px 16px; }
  .group { margin-bottom: 8px; }
  .items { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
}
</style>
