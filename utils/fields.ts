import type { FieldOption, FieldType, FormField, FormSchema } from './schema'

export interface FieldTypeMeta {
  type: FieldType
  label: string
  icon: string
  group: 'Basic' | 'Choice' | 'Advanced'
  /** Which settings make sense for this type */
  supports: {
    placeholder?: boolean
    options?: boolean
    length?: boolean
    range?: boolean
    pattern?: boolean
    accept?: boolean
  }
}

export const FIELD_META: Record<FieldType, FieldTypeMeta> = {
  text: { type: 'text', label: 'Short text', icon: 'Aa', group: 'Basic', supports: { placeholder: true, length: true, pattern: true } },
  textarea: { type: 'textarea', label: 'Long text', icon: '¶', group: 'Basic', supports: { placeholder: true, length: true } },
  email: { type: 'email', label: 'Email', icon: '@', group: 'Basic', supports: { placeholder: true } },
  number: { type: 'number', label: 'Number', icon: '#', group: 'Basic', supports: { placeholder: true, range: true } },
  phone: { type: 'phone', label: 'Phone', icon: '☏', group: 'Basic', supports: { placeholder: true, pattern: true } },
  url: { type: 'url', label: 'URL', icon: '🔗', group: 'Basic', supports: { placeholder: true } },
  select: { type: 'select', label: 'Dropdown', icon: '▾', group: 'Choice', supports: { placeholder: true, options: true } },
  radio: { type: 'radio', label: 'Single choice', icon: '◉', group: 'Choice', supports: { options: true } },
  checkboxGroup: { type: 'checkboxGroup', label: 'Multiple choice', icon: '☑', group: 'Choice', supports: { options: true } },
  checkbox: { type: 'checkbox', label: 'Checkbox', icon: '✓', group: 'Choice', supports: {} },
  date: { type: 'date', label: 'Date', icon: '📅', group: 'Advanced', supports: {} },
  file: { type: 'file', label: 'File upload', icon: '⇪', group: 'Advanced', supports: { accept: true } },
}

export const FIELD_GROUPS = ['Basic', 'Choice', 'Advanced'] as const

export function uid(prefix = 'f'): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${rand}`
}

export function slugify(text: string): string {
  const s = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
  return s || 'field'
}

/** Make a key unique among existing field names: email, email_2, email_3 … */
export function uniqueName(base: string, taken: string[]): string {
  const root = slugify(base)
  let name = root
  let n = 2
  while (taken.includes(name)) name = `${root}_${n++}`
  return name
}

export function makeOption(label: string): FieldOption {
  return { id: uid('o'), label, value: slugify(label) }
}

export function createField(type: FieldType, existing: FormField[] = []): FormField {
  const meta = FIELD_META[type]
  const label = meta.label
  const field: FormField = {
    id: uid(),
    type,
    label,
    name: uniqueName(label, existing.map(f => f.name)),
    required: false,
    width: 'full',
    validation: {},
  }
  if (meta.supports.placeholder) field.placeholder = ''
  if (meta.supports.options) field.options = [makeOption('Option 1'), makeOption('Option 2'), makeOption('Option 3')]
  if (type === 'checkbox') field.label = 'I agree to the terms'
  return field
}

export function emptySchema(): FormSchema {
  return {
    version: 1,
    title: 'Untitled form',
    description: '',
    submitLabel: 'Submit',
    fields: [],
  }
}

/** Initial value for a field in the preview */
export function initialValue(field: FormField): unknown {
  if (field.type === 'checkbox') return false
  if (field.type === 'checkboxGroup') return []
  if (field.type === 'file') return null
  return ''
}
