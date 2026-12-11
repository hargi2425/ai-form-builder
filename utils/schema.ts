import { z } from 'zod'

/**
 * The form definition ("schema") is the single source of truth.
 * The editor edits it, the preview renders it, and (in Phase 2) the AI generates it.
 * Zod validates anything that comes from outside: imported JSON, saved drafts, AI output.
 */

export const FIELD_TYPES = [
  'text',
  'email',
  'number',
  'phone',
  'url',
  'textarea',
  'select',
  'radio',
  'checkbox',
  'checkboxGroup',
  'date',
  'file',
] as const

export const fieldTypeSchema = z.enum(FIELD_TYPES)

export const optionSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  value: z.string(),
})

export const validationSchema = z.object({
  minLength: z.number().int().nonnegative().optional(),
  maxLength: z.number().int().positive().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
  accept: z.string().optional(),
})

export const fieldSchema = z.object({
  id: z.string().min(1),
  type: fieldTypeSchema,
  label: z.string(),
  name: z.string().min(1),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  required: z.boolean(),
  width: z.enum(['full', 'half']),
  options: z.array(optionSchema).optional(),
  validation: validationSchema,
})

export const formSchema = z.object({
  version: z.literal(1),
  title: z.string(),
  description: z.string(),
  submitLabel: z.string(),
  fields: z.array(fieldSchema),
})

export type FieldType = z.infer<typeof fieldTypeSchema>
export type FieldOption = z.infer<typeof optionSchema>
export type FieldValidation = z.infer<typeof validationSchema>
export type FormField = z.infer<typeof fieldSchema>
export type FormSchema = z.infer<typeof formSchema>

/** Parse unknown input (imported JSON, localStorage, AI output) into a valid schema. */
export function parseFormSchema(input: unknown): { ok: true, schema: FormSchema } | { ok: false, errors: string[] } {
  const result = formSchema.safeParse(input)
  if (result.success) {
    const names = result.data.fields.map(f => f.name)
    const duplicate = names.find((n, i) => names.indexOf(n) !== i)
    if (duplicate) return { ok: false, errors: [`Duplicate field key "${duplicate}"`] }
    return { ok: true, schema: result.data }
  }
  return {
    ok: false,
    errors: result.error.issues.slice(0, 5).map(i => `${i.path.join('.') || 'form'}: ${i.message}`),
  }
}
