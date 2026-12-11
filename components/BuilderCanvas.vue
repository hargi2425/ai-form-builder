<script setup lang="ts">
import draggable from 'vuedraggable'
import type { FormField } from '~/utils/schema'
import { TEMPLATES } from '~/utils/templates'

const store = useBuilderStore()

// v-model for vuedraggable: every reorder / drop goes through the store (and history)
const list = computed<FormField[]>({
  get: () => store.fields,
  set: next => store.setFields(next),
})
</script>

<template>
  <section class="canvas" aria-label="Form editor" @click.self="store.select(null)">
    <AiPanel class="ai-card" />
    <div class="sheet">
      <header
        class="form-head"
        :class="{ selected: store.selectedId === null }"
        tabindex="0"
        role="button"
        aria-label="Edit form title and settings"
        @click="store.select(null)"
        @keydown.enter.self.prevent="store.select(null)"
      >
        <h1 class="form-title">{{ store.schema.title || 'Untitled form' }}</h1>
        <p v-if="store.schema.description" class="form-desc">{{ store.schema.description }}</p>
        <p v-else class="form-desc placeholder">Add a description in form settings</p>
      </header>

      <draggable
        v-model="list"
        item-key="id"
        group="fields"
        handle=".drag-handle"
        :animation="160"
        ghost-class="ghost"
        class="fields"
        :class="{ empty: store.fields.length === 0 }"
      >
        <template #item="{ element, index }">
          <FieldCard
            :field="element"
            :index="index"
            :total="store.fields.length"
            :selected="store.selectedId === element.id"
          />
        </template>
        <template #footer>
          <div v-if="store.fields.length === 0" class="empty-state">
            <p class="empty-title">Your form is empty</p>
            <p class="empty-text">Drag a field here from the left, click one to add it, or start from a template:</p>
            <div class="templates">
              <button
                v-for="t in TEMPLATES"
                :key="t.id"
                class="tpl"
                type="button"
                @click="store.loadSchema(t.make())"
              >
                <strong>{{ t.name }}</strong>
                <span>{{ t.description }}</span>
              </button>
            </div>
          </div>
        </template>
      </draggable>

      <div v-if="store.fields.length" class="submit-mock" aria-hidden="true">
        <span class="btn btn-primary">{{ store.schema.submitLabel || 'Submit' }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.canvas { overflow-y: auto; padding: 28px 24px 80px; }
.ai-card {
  max-width: 720px;
  margin: 0 auto 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow);
  background: linear-gradient(180deg, var(--accent-soft), var(--panel) 70%);
}
.sheet {
  max-width: 720px;
  margin: 0 auto;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--shadow);
  padding: 8px 24px 24px;
}
.form-head {
  margin: 0 -12px 16px;
  padding: 16px 12px 14px;
  border-radius: var(--radius);
  border: 1px solid transparent;
  cursor: pointer;
}
.form-head:hover { border-color: var(--border); }
.form-head.selected { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.form-title { font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
.form-desc { color: var(--muted); margin-top: 4px; }
.form-desc.placeholder { color: var(--subtle); font-style: italic; }

.fields { display: flex; flex-wrap: wrap; gap: 12px; min-height: 120px; }
.fields > :deep(.card) { flex: 1 1 100%; }
.fields > :deep(.card.half) { flex: 1 1 calc(50% - 6px); min-width: 240px; }
.fields.empty { border: 2px dashed var(--border-strong); border-radius: var(--radius); padding: 12px; }
:deep(.ghost) { opacity: 0.45; border-style: dashed !important; border-color: var(--accent) !important; }

.empty-state { width: 100%; text-align: center; padding: 28px 12px; }
.empty-title { font-weight: 700; font-size: 15px; }
.empty-text { color: var(--muted); margin: 4px 0 16px; }
.templates { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; text-align: left; }
.tpl {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel-2);
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.tpl:hover { border-color: var(--accent); background: var(--accent-soft); }
.tpl span { color: var(--muted); font-size: 12.5px; }

.submit-mock { margin-top: 20px; }
.submit-mock .btn { pointer-events: none; }

@media (max-width: 900px) {
  .canvas { padding: 16px 12px 40px; }
  .sheet { padding: 4px 14px 18px; }
}
</style>
