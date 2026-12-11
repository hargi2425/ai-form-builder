import type { FormField } from './schema'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (value === false) return true
  return false
}

/** Returns an error message, or null when the value is valid. */
export function validateField(field: FormField, value: unknown): string | null {
  const v = field.validation
  const label = field.label || 'This field'

  if (isEmpty(value)) {
    if (!field.required) return null
    return field.type === 'checkbox' ? 'Please tick this box to continue' : `${label} is required`
  }

  if (typeof value === 'string') {
    const text = value.trim()
    if (field.type === 'email' && !EMAIL_RE.test(text)) return 'Enter a valid email address'
    if (field.type === 'phone' && !PHONE_RE.test(text)) return 'Enter a valid phone number'
    if (field.type === 'url') {
      try {
        const u = new URL(text)
        if (!/^https?:$/.test(u.protocol)) return 'URL must start with http:// or https://'
      }
      catch {
        return 'Enter a valid URL, e.g. https://example.com'
      }
    }
    if (field.type === 'number') {
      const n = Number(text)
      if (Number.isNaN(n)) return 'Enter a number'
      if (v.min !== undefined && n < v.min) return `Must be at least ${v.min}`
      if (v.max !== undefined && n > v.max) return `Must be at most ${v.max}`
    }
    if (v.minLength !== undefined && text.length < v.minLength) return `Use at least ${v.minLength} characters`
    if (v.maxLength !== undefined && text.length > v.maxLength) return `Use at most ${v.maxLength} characters`
    if (v.pattern) {
      try {
        if (!new RegExp(v.pattern).test(text)) return v.patternMessage || 'Invalid format'
      }
      catch {
        // An invalid pattern typed in the editor should not break the preview
      }
    }
  }

  if (field.type === 'file' && value instanceof File && v.accept) {
    const accepted = v.accept.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    const name = value.name.toLowerCase()
    const type = value.type.toLowerCase()
    const ok = accepted.some(a =>
      a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : type === a,
    )
    if (!ok) return `Allowed file types: ${v.accept}`
  }

  return null
}

export function validateAll(fields: FormField[], values: Record<string, unknown>): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of fields) {
    const err = validateField(f, values[f.name])
    if (err) errors[f.name] = err
  }
  return errors
}
