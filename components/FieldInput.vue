<script setup lang="ts">
import type { FormField } from '~/utils/schema'

/**
 * Renders one form control from its schema definition.
 * Used interactively in the preview and as a disabled mock-up on the editor canvas.
 */
const props = defineProps<{
  field: FormField
  modelValue?: unknown
  error?: string | null
  disabled?: boolean
  idPrefix?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: unknown]
  'blur': []
}>()

const id = computed(() => `${props.idPrefix ?? 'fld'}-${props.field.id}`)
const describedBy = computed(() => {
  const ids = []
  if (props.field.helpText) ids.push(`${id.value}-help`)
  if (props.error) ids.push(`${id.value}-err`)
  return ids.join(' ') || undefined
})

const inputType = computed(() => {
  switch (props.field.type) {
    case 'email': return 'email'
    case 'number': return 'number'
    case 'phone': return 'tel'
    case 'url': return 'url'
    case 'date': return 'date'
    default: return 'text'
  }
})

const textValue = computed({
  get: () => (props.modelValue ?? '') as string,
  set: v => emit('update:modelValue', v),
})

const groupValue = computed<string[]>(() => (Array.isArray(props.modelValue) ? props.modelValue : []) as string[])
function toggleGroup(value: string, checked: boolean) {
  const next = checked ? [...groupValue.value, value] : groupValue.value.filter(v => v !== value)
  emit('update:modelValue', next)
}

function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0] ?? null
  emit('update:modelValue', file)
  emit('blur')
}

const isGroup = computed(() => ['radio', 'checkboxGroup'].includes(props.field.type))
</script>

<template>
  <div class="field">
    <!-- Single checkbox: label sits next to the box -->
    <template v-if="field.type === 'checkbox'">
      <label class="check" :for="id">
        <input
          :id="id"
          type="checkbox"
          :name="field.name"
          :checked="!!modelValue"
          :disabled="disabled"
          :aria-invalid="!!error"
          :aria-describedby="describedBy"
          :aria-required="field.required"
          @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked); emit('blur')"
        >
        <span>{{ field.label }}<span v-if="field.required" class="req" aria-hidden="true">*</span></span>
      </label>
    </template>

    <!-- Radio / checkbox groups use fieldset + legend -->
    <fieldset v-else-if="isGroup" class="group" :aria-describedby="describedBy">
      <legend class="label">
        {{ field.label }}<span v-if="field.required" class="req" aria-hidden="true">*</span>
      </legend>
      <div class="options">
        <label v-for="o in field.options ?? []" :key="o.id" class="check">
          <input
            v-if="field.type === 'radio'"
            type="radio"
            :name="`${idPrefix}-${field.name}`"
            :value="o.value"
            :checked="modelValue === o.value"
            :disabled="disabled"
            @change="emit('update:modelValue', o.value); emit('blur')"
          >
          <input
            v-else
            type="checkbox"
            :value="o.value"
            :checked="groupValue.includes(o.value)"
            :disabled="disabled"
            @change="toggleGroup(o.value, ($event.target as HTMLInputElement).checked); emit('blur')"
          >
          <span>{{ o.label || 'Untitled option' }}</span>
        </label>
      </div>
    </fieldset>

    <template v-else>
      <label class="label" :for="id">
        {{ field.label || 'Untitled field' }}<span v-if="field.required" class="req" aria-hidden="true">*</span>
      </label>

      <textarea
        v-if="field.type === 'textarea'"
        :id="id"
        v-model="textValue"
        class="textarea"
        :name="field.name"
        :placeholder="field.placeholder"
        :disabled="disabled"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        :aria-required="field.required"
        :maxlength="field.validation.maxLength"
        @blur="emit('blur')"
      />

      <select
        v-else-if="field.type === 'select'"
        :id="id"
        v-model="textValue"
        class="select"
        :name="field.name"
        :disabled="disabled"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        :aria-required="field.required"
        @blur="emit('blur')"
      >
        <option value="" disabled>{{ field.placeholder || 'Select an option' }}</option>
        <option v-for="o in field.options ?? []" :key="o.id" :value="o.value">{{ o.label || 'Untitled option' }}</option>
      </select>

      <input
        v-else-if="field.type === 'file'"
        :id="id"
        type="file"
        class="input file"
        :name="field.name"
        :accept="field.validation.accept"
        :disabled="disabled"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        :aria-required="field.required"
        @change="onFile"
      >

      <input
        v-else
        :id="id"
        v-model="textValue"
        class="input"
        :type="inputType"
        :name="field.name"
        :placeholder="field.placeholder"
        :disabled="disabled"
        :min="field.validation.min"
        :max="field.validation.max"
        :maxlength="field.validation.maxLength"
        :aria-invalid="!!error"
        :aria-describedby="describedBy"
        :aria-required="field.required"
        @blur="emit('blur')"
      >
    </template>

    <p v-if="field.helpText" :id="`${id}-help`" class="help">{{ field.helpText }}</p>
    <p v-if="error" :id="`${id}-err`" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.group { border: 0; padding: 0; margin: 0; min-width: 0; }
.options { display: flex; flex-direction: column; gap: 8px; }
.file { padding: 6px 8px; height: auto; }
</style>
