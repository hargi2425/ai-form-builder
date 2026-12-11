import type { FieldType, FormField, FormSchema } from './schema'
import { createField, makeOption, slugify } from './fields'

type FieldSpec = Partial<Omit<FormField, 'id' | 'type' | 'options'>> & { type: FieldType, label: string, options?: string[] }

function build(title: string, description: string, submitLabel: string, specs: FieldSpec[]): FormSchema {
  const fields: FormField[] = []
  for (const spec of specs) {
    const { options, ...rest } = spec
    const field = createField(spec.type, fields)
    Object.assign(field, rest, { name: rest.name ?? slugify(spec.label) })
    if (options) field.options = options.map(makeOption)
    field.validation = { ...field.validation, ...(rest.validation ?? {}) }
    fields.push(field)
  }
  return { version: 1, title, description, submitLabel, fields }
}

export interface FormTemplate {
  id: string
  name: string
  description: string
  make: () => FormSchema
}

export const TEMPLATES: FormTemplate[] = [
  {
    id: 'contact',
    name: 'Contact us',
    description: 'Name, email, topic and message',
    make: () => build('Contact us', 'We usually reply within one working day.', 'Send message', [
      { type: 'text', label: 'Full name', required: true, width: 'half', placeholder: 'Jane Doe' },
      { type: 'email', label: 'Email', required: true, width: 'half', placeholder: 'jane@example.com' },
      { type: 'select', label: 'Topic', required: true, placeholder: 'Choose a topic', options: ['Sales', 'Support', 'Partnership', 'Other'] },
      { type: 'textarea', label: 'Message', required: true, placeholder: 'How can we help?', validation: { minLength: 10, maxLength: 1000 } },
    ]),
  },
  {
    id: 'job',
    name: 'Job application',
    description: 'Candidate details, experience and resume',
    make: () => build('Job application – Frontend Developer', 'Tell us about yourself. It takes about 3 minutes.', 'Submit application', [
      { type: 'text', label: 'Full name', required: true, width: 'half' },
      { type: 'email', label: 'Email', required: true, width: 'half' },
      { type: 'phone', label: 'Phone', width: 'half', placeholder: '+91 98765 43210' },
      { type: 'url', label: 'LinkedIn profile', name: 'linkedin', width: 'half', placeholder: 'https://linkedin.com/in/…' },
      { type: 'select', label: 'Years of experience', name: 'experience', required: true, placeholder: 'Select', options: ['0–2 years', '3–5 years', '6–8 years', '9+ years'] },
      { type: 'checkboxGroup', label: 'Frameworks you have used', name: 'frameworks', options: ['Vue.js', 'React', 'Angular', 'Svelte'] },
      { type: 'file', label: 'Resume', required: true, validation: { accept: '.pdf,.doc,.docx' }, helpText: 'PDF or Word, max one file' },
      { type: 'checkbox', label: 'I agree to the privacy policy', name: 'consent', required: true },
    ]),
  },
  {
    id: 'event',
    name: 'Event registration',
    description: 'Attendee info, date and ticket type',
    make: () => build('Event registration', 'Reserve your seat for the meetup.', 'Register', [
      { type: 'text', label: 'Full name', required: true },
      { type: 'email', label: 'Email', required: true, width: 'half' },
      { type: 'number', label: 'Number of guests', name: 'guests', width: 'half', validation: { min: 1, max: 5 } },
      { type: 'date', label: 'Preferred date', name: 'date', required: true, width: 'half' },
      { type: 'radio', label: 'Ticket type', name: 'ticket', required: true, width: 'half', options: ['Standard', 'VIP', 'Student'] },
      { type: 'textarea', label: 'Dietary requirements', name: 'dietary', placeholder: 'Optional' },
    ]),
  },
]
