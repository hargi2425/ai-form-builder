# AI Form Builder

A form builder for Vue 3. Describe a form in plain English and AI builds it, or design it with drag and drop. Then test it in a live preview with working validation and export it as a JSON schema or as a ready-to-use Vue component.

**Live demo:** https://ai-form-builder-gray.vercel.app/

## Features

- **Generate with AI.** Type something like "a job application form for a frontend developer with resume upload" and Gemini designs the form: field types, labels, options, half/full widths and validation rules.
- **Edit with AI.** Once a form exists, ask for changes in plain English, e.g. "make phone required and add a company field after email". Fields you didn't mention keep their settings, and every AI change can be undone.
- **Drag-and-drop editor.** Drag fields from the palette onto the form, or click one to add it. Reorder fields by dragging the handle or with Alt+↑/↓.
- **12 field types:** short text, long text, email, number, phone, URL, dropdown, single choice, multiple choice, checkbox, date and file upload.
- **Field settings:** label, key, placeholder, help text, required, full or half width, options (with drag reorder and bulk paste), plus validation rules (min/max length, min/max value, regex pattern with a custom message, allowed file types).
- **Live preview.** A real, working form with validation on blur, an error summary, and focus moved to the first invalid field. Submitting shows the exact data the form would send.
- **Undo / redo** with a 100-step history. Typing a label counts as one step, not one step per keystroke. Shortcuts: Ctrl/⌘+Z and Ctrl/⌘+Shift+Z.
- **Export** the form as a JSON schema, or as a standalone **Vue 3 single-file component** with validation and no dependencies.
- **Import** a JSON schema. It is checked with Zod before loading, and the import can be undone.
- **Autosave** to localStorage, so a draft survives a page reload.
- **Templates:** contact form, job application, event registration.
- **Accessible:** labelled controls, `fieldset`/`legend` for option groups, `aria-invalid` and `aria-describedby` on errors, full keyboard support, and support for the reduced-motion setting.
- **Light and dark themes** that follow the system setting.

## How it works

```
             ┌──────────────┐
 Palette ──▶ │  FormSchema  │ ──▶ Live preview (FieldInput + validate.ts)
 Canvas  ──▶ │ (Pinia store)│ ──▶ JSON export
 Settings ─▶ │  + history   │ ──▶ Vue SFC export (codegen.ts)
             └──────────────┘
                    ▲
       Import / templates / AI — validated with Zod
```

**One schema drives everything.** The editor, the preview and both exporters all read the same `FormSchema` object. Anything that comes from outside the app (an imported file, a saved draft, or in Phase 2 the AI's output) must pass `parseFormSchema()` before it reaches the store, so invalid data is never rendered.

| File | Purpose |
| --- | --- |
| `utils/schema.ts` | Zod schema, TypeScript types and `parseFormSchema()` |
| `utils/fields.ts` | Field type metadata, field factory, unique key generation |
| `utils/validate.ts` | Runtime validation used by the preview |
| `utils/ai.ts` | Prompt, Gemini response schema, and `normaliseAiForm()`, which repairs model output (unknown types, duplicate keys, invalid regex, min > max) |
| `server/api/generate.post.ts` | Server route that calls Gemini. The API key never reaches the browser |
| `utils/codegen.ts` | Turns a schema into a Vue 3 SFC |
| `stores/builder.ts` | Pinia store: every change goes through `commit()` so it can be undone |
| `components/` | Toolbar, palette, canvas, field card, settings panel, preview, export dialog |

## How the AI part is made safe and reliable

1. **The key stays on the server.** The browser calls `/api/generate`, and only the Nuxt server route talks to Gemini, using `NUXT_GEMINI_API_KEY`.
2. **Structured output.** Gemini runs in JSON mode with a `responseSchema`, so field types are limited to the 12 the editor supports.
3. **Never trust the model.** `normaliseAiForm()` fixes or drops anything invalid: unknown types, duplicate keys, broken regexes, impossible ranges, and missing options. Then `parseFormSchema()` (Zod) validates the result on the server, and again in the browser.
4. **Input limits.** Prompts are limited to 1000 characters, there is a per-IP rate limit and a 45-second timeout, and the user's text is wrapped as data to reduce prompt injection.
5. **Safe errors.** Provider errors are logged on the server, and the user sees a clear, friendly message (for example, "free quota used up, try again in a minute").
6. **Undoable.** An AI result is loaded through the same history as manual edits, so one Undo reverts it.

## Tech stack

Nuxt 3 (client-side app + server API route) · Vue 3 `<script setup>` · TypeScript · Pinia · vuedraggable (SortableJS) · Zod · Google Gemini API (REST, JSON mode). Hand-written CSS with custom properties, no UI library.

## Run locally

```bash
npm install
cp .env.example .env   # then paste your Gemini key into .env
npm run dev            # http://localhost:3000
```

Get a free Gemini API key at [Google AI Studio](https://aistudio.google.com/apikey). Without a key, everything except the AI panel still works.

## Deploy (free)

1. Push the project to GitHub. `.env` is in `.gitignore`, so your key is never committed.
2. On Vercel, choose **Add New → Project** and import the repo. Vercel detects Nuxt automatically.
3. Under **Environment Variables**, add `NUXT_GEMINI_API_KEY` with your key. Optionally add `NUXT_GEMINI_MODEL`.
4. Click **Deploy**.

> Use the default build (`nuxt build`), not `nuxt generate`. A static build has no server, so the AI route would not exist.

## Roadmap

- [x] Schema-driven editor, preview, validation, undo/redo, import/export, Vue code export
- [x] AI generation and AI editing with Gemini (structured output + validation)
- [ ] Conditional logic (show a field only when another field has a certain value)
- [ ] Multi-step forms
- [ ] Unit tests for `validate.ts`, `codegen.ts` and the store's history
