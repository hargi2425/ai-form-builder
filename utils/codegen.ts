import type { FormField, FormSchema } from './schema'

/**
 * Generates a standalone Vue 3 SFC (<script setup>) from the schema,
 * so a form designed in the builder can be dropped into any Vue project.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const js = (v: unknown) => JSON.stringify(v)

function initial(f: FormField): string {
  if (f.type === 'checkbox') return 'false'
  if (f.type === 'checkboxGroup') return '[]'
  if (f.type === 'file') return 'null'
  return '\'\''
}

function rules(f: FormField): string[] {
  const v = f.validation
  const label = f.label || f.name
  const out: string[] = []
  const val = `form.${f.name}`
  if (f.required) {
    const empty = f.type === 'checkboxGroup' ? `!${val}.length` : f.type === 'checkbox' ? `!${val}` : f.type === 'file' ? `!${val}` : `!String(${val}).trim()`
    out.push(`if (${empty}) return ${js(f.type === 'checkbox' ? 'Please tick this box to continue' : `${label} is required`)}`)
  }
  const str = `String(${val} ?? '').trim()`
  if (f.type === 'email') out.push(`if (${str} && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(${str})) return 'Enter a valid email address'`)
  if (f.type === 'phone') out.push(`if (${str} && !/^\\+?[0-9\\s\\-()]{7,20}$/.test(${str})) return 'Enter a valid phone number'`)
  if (f.type === 'url') out.push(`if (${str} && !/^https?:\\/\\/\\S+$/.test(${str})) return 'Enter a valid URL'`)
  if (v.min !== undefined) out.push(`if (${str} && Number(${val}) < ${v.min}) return 'Must be at least ${v.min}'`)
  if (v.max !== undefined) out.push(`if (${str} && Number(${val}) > ${v.max}) return 'Must be at most ${v.max}'`)
  if (v.minLength !== undefined) out.push(`if (${str} && ${str}.length < ${v.minLength}) return 'Use at least ${v.minLength} characters'`)
  if (v.maxLength !== undefined) out.push(`if (${str}.length > ${v.maxLength}) return 'Use at most ${v.maxLength} characters'`)
  if (v.pattern) {
    try {
      new RegExp(v.pattern)
      out.push(`if (${str} && !new RegExp(${js(v.pattern)}).test(${str})) return ${js(v.patternMessage || 'Invalid format')}`)
    }
    catch { /* skip invalid pattern */ }
  }
  return out
}

function control(f: FormField): string {
  const id = `f-${f.name}`
  const req = f.required ? '<span aria-hidden="true">*</span>' : ''
  const aria = `:aria-invalid="!!errors.${f.name}" :aria-describedby="errors.${f.name} ? '${id}-err' : undefined"`
  const label = `<label for="${id}">${esc(f.label)}${req}</label>`
  const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''
  const opts = f.options ?? []

  switch (f.type) {
    case 'textarea':
      return `${label}\n      <textarea id="${id}" v-model="form.${f.name}"${ph} ${aria} @blur="check('${f.name}')" />`
    case 'select':
      return `${label}\n      <select id="${id}" v-model="form.${f.name}" ${aria} @blur="check('${f.name}')">\n        <option value="" disabled>${esc(f.placeholder || 'Select an option')}</option>\n${opts.map(o => `        <option value="${esc(o.value)}">${esc(o.label)}</option>`).join('\n')}\n      </select>`
    case 'radio':
    case 'checkboxGroup': {
      const t = f.type === 'radio' ? 'radio' : 'checkbox'
      return `<fieldset ${aria}>\n        <legend>${esc(f.label)}${req}</legend>\n${opts.map(o => `        <label><input type="${t}" v-model="form.${f.name}" value="${esc(o.value)}" @change="check('${f.name}')"> ${esc(o.label)}</label>`).join('\n')}\n      </fieldset>`
    }
    case 'checkbox':
      return `<label><input id="${id}" type="checkbox" v-model="form.${f.name}" ${aria} @change="check('${f.name}')"> ${esc(f.label)}${req}</label>`
    case 'file':
      return `${label}\n      <input id="${id}" type="file"${f.validation.accept ? ` accept="${esc(f.validation.accept)}"` : ''} ${aria} @change="form.${f.name} = $event.target.files?.[0] ?? null; check('${f.name}')">`
    default: {
      const type = { email: 'email', number: 'number', phone: 'tel', url: 'url', date: 'date' }[f.type as string] ?? 'text'
      return `${label}\n      <input id="${id}" type="${type}" v-model${f.type === 'number' ? '.number' : ''}="form.${f.name}"${ph} ${aria} @blur="check('${f.name}')">`
    }
  }
}

export function generateVueSfc(schema: FormSchema): string {
  const fields = schema.fields
  const state = fields.map(f => `  ${f.name}: ${initial(f)},`).join('\n')
  const validators = fields.map((f) => {
    const r = rules(f)
    return `  ${f.name}: () => {\n${r.map(l => `    ${l}`).join('\n')}${r.length ? '\n' : ''}    return ''\n  },`
  }).join('\n')

  const body = fields.map(f => `    <div class="field${f.width === 'half' ? ' half' : ''}">
      ${control(f)}${f.helpText ? `\n      <small>${esc(f.helpText)}</small>` : ''}
      <p v-if="errors.${f.name}" id="f-${f.name}-err" class="error" role="alert">{{ errors.${f.name} }}</p>
    </div>`).join('\n')

  return `<!-- Generated by AI Form Builder -->
<script setup>
import { reactive } from 'vue'

const emit = defineEmits(['submit'])

const form = reactive({
${state}
})

const errors = reactive({})

const validators = {
${validators}
}

function check(name) {
  errors[name] = validators[name]()
}

function onSubmit() {
  Object.keys(validators).forEach(check)
  if (Object.values(errors).some(Boolean)) return
  emit('submit', { ...form })
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <h2>${esc(schema.title)}</h2>${schema.description ? `\n    <p>${esc(schema.description)}</p>` : ''}
${body}
    <button type="submit">${esc(schema.submitLabel || 'Submit')}</button>
  </form>
</template>

<style scoped>
.form { display: flex; flex-wrap: wrap; gap: 16px; max-width: 640px; }
.form > h2, .form > p, .form > button { flex-basis: 100%; margin: 0; }
.form > button { flex-basis: auto; }
.field { flex: 1 1 100%; display: flex; flex-direction: column; gap: 4px; }
.field.half { flex: 1 1 calc(50% - 8px); min-width: 220px; }
fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
.error { color: #d92d20; margin: 0; font-size: 13px; }
</style>
`
}
