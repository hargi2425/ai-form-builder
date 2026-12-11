import { GEMINI_RESPONSE_SCHEMA, PROMPT_MAX, SYSTEM_INSTRUCTION, normaliseAiForm, toAiForm } from '~/utils/ai'
import { parseFormSchema } from '~/utils/schema'
import type { FormSchema } from '~/utils/schema'

/**
 * POST /api/generate
 * body: { prompt: string, current?: FormSchema }
 *   - without `current`: create a new form from the description
 *   - with `current`: apply the instruction to the existing form
 *
 * The Gemini API key lives only here, on the server (NUXT_GEMINI_API_KEY). It is never sent to the browser.
 */

// Best-effort per-IP rate limit. On serverless each instance has its own memory,
// so this mainly stops accidental loops and casual abuse of the free quota.
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 8
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(t => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > MAX_PER_WINDOW
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const apiKey = String(config.geminiApiKey || '')
  const model = String(config.geminiModel || 'gemini-3.1-flash-lite')
  if (!apiKey) {
    throw createError({ statusCode: 503, statusMessage: 'AI is not configured', data: { message: 'AI generation is not set up on this server. Add NUXT_GEMINI_API_KEY to the environment.' } })
  }

  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  if (rateLimited(ip)) {
    throw createError({ statusCode: 429, statusMessage: 'Too many requests', data: { message: 'Too many requests. Please wait a minute and try again.' } })
  }

  const body = await readBody<{ prompt?: unknown, current?: unknown }>(event).catch(() => null)
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
  if (prompt.length < 3) {
    throw createError({ statusCode: 400, statusMessage: 'Bad request', data: { message: 'Describe the form you want.' } })
  }
  if (prompt.length > PROMPT_MAX) {
    throw createError({ statusCode: 400, statusMessage: 'Bad request', data: { message: `Keep the description under ${PROMPT_MAX} characters.` } })
  }

  let current: FormSchema | undefined
  if (body?.current !== undefined) {
    const parsed = parseFormSchema(body.current)
    if (!parsed.ok) {
      throw createError({ statusCode: 400, statusMessage: 'Bad request', data: { message: 'The current form is not valid.' } })
    }
    current = parsed.schema
  }

  // The user's text is wrapped and labelled as data, which makes prompt-injection attempts less effective
  const userText = current
    ? `Here is the current form as JSON:\n${JSON.stringify(toAiForm(current))}\n\nApply this change and return the complete updated form. Keep everything the change does not mention exactly as it is.\n<request>\n${prompt}\n</request>`
    : `Design a form for this request:\n<request>\n${prompt}\n</request>`

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: 0.4,
          maxOutputTokens: 8192,
        },
      }),
      signal: AbortSignal.timeout(45_000),
    })
  }
  catch (err) {
    const timeout = err instanceof Error && err.name === 'TimeoutError'
    throw createError({ statusCode: 504, statusMessage: 'AI unavailable', data: { message: timeout ? 'The AI took too long to answer. Please try again.' : 'Could not reach the AI service. Please try again.' } })
  }

  if (!res.ok) {
    // Log details on the server only; never forward the provider's raw error to the browser
    const detail = await res.text().catch(() => '')
    console.error(`[generate] Gemini ${res.status}: ${detail.slice(0, 500)}`)
    const message = res.status === 429
      ? 'The free AI quota is used up for now. Please try again in a minute.'
      : res.status === 400 || res.status === 404
        ? 'The AI request was rejected. Check the model name and API key on the server.'
        : 'The AI service had a problem. Please try again.'
    throw createError({ statusCode: 502, statusMessage: 'AI error', data: { message } })
  }

  const data = await res.json() as {
    candidates?: { content?: { parts?: { text?: string }[] }, finishReason?: string }[]
    promptFeedback?: { blockReason?: string }
  }

  if (data.promptFeedback?.blockReason) {
    throw createError({ statusCode: 422, statusMessage: 'Blocked', data: { message: 'The AI declined this request. Try rewording it.' } })
  }

  const candidate = data.candidates?.[0]
  const text = candidate?.content?.parts?.map(p => p.text ?? '').join('') ?? ''
  let raw: unknown
  try {
    raw = JSON.parse(text)
  }
  catch {
    console.error(`[generate] Unparseable output (finishReason=${candidate?.finishReason}): ${text.slice(0, 300)}`)
    throw createError({ statusCode: 502, statusMessage: 'AI error', data: { message: candidate?.finishReason === 'MAX_TOKENS' ? 'The form was too large to generate. Try asking for fewer fields.' : 'The AI returned an invalid answer. Please try again.' } })
  }

  const result = normaliseAiForm(raw, current)
  if (!result.ok) {
    throw createError({ statusCode: 422, statusMessage: 'Invalid form', data: { message: result.errors[0] } })
  }
  return { schema: result.schema }
})
