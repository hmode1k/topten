import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Admin-only helper: sends ONE answer word to an AI and returns accepted alternative spellings.
// Secrets (Supabase > Edge Functions > Secrets): GROQ_API_KEY (required), GROQ_MODEL (optional).
// The key lives only here; it is never in the frontend or the repo.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MAX_RETURNED = 15 // the most aliases we hand back for one answer
const MAX_ALIAS_LENGTH = 60 // same limit the database enforces
// Best first. The function asks Groq which models this key can use and takes the first one from this list that exists.
const PREFERRED_MODELS = [
  'openai/gpt-oss-120b',
  'llama-3.3-70b-versatile',
  'qwen/qwen3-32b',
  'openai/gpt-oss-20b',
  'llama-3.1-8b-instant',
]
// Models that are not for chat (speech, safety filters, etc.) are never picked automatically.
const NOT_CHAT = /whisper|guard|tts|orpheus|playai|embed|compound/i

let cachedModel: { id: string; at: number } | null = null

async function chooseModel(apiKey: string): Promise<string> {
  const override = Deno.env.get('GROQ_MODEL')
  if (override) return override
  if (cachedModel && Date.now() - cachedModel.at < 3600_000) return cachedModel.id
  const response = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: `Bearer ${apiKey}` } })
  if (!response.ok) throw new Error(`Could not list the AI models: HTTP ${response.status} ${await response.text()}`)
  const data = await response.json() as { data?: { id?: string }[] }
  const ids = (data.data ?? []).map((m) => m.id).filter((id): id is string => typeof id === 'string' && !NOT_CHAT.test(id))
  const id = PREFERRED_MODELS.find((name) => ids.includes(name)) ?? ids.find((name) => /llama|gpt-oss|qwen|mistral/i.test(name)) ?? ids[0]
  if (!id) throw new Error('No chat model is available for this AI key.')
  cachedModel = { id, at: Date.now() }
  return id
}

// Some models add thinking text around the JSON; take the first {...} block.
function extractJson(text: string): string {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  return start !== -1 && end > start ? text.slice(start, end + 1) : text
}

const SYSTEM_PROMPT = `You help an Arabic guessing game accept more spellings of an answer. The player types answers in Arabic (some type Latin letters). You receive ONE answer word and must return alternative spellings that should also be accepted.

Produce these kinds of alternatives, in this order of importance:
1. The Arabic translation of the word (example: spider -> عنكبوت).
2. The word written exactly as it sounds, in Arabic letters (example: spider -> سبايدر). If there are two common ways to write the sound, give both.
3. Variants of the Arabic translation that Arabic speakers might type: with the prefix ال and without it, plural or singular if people commonly use it, and any other form the word may reasonably take. Do the same for the Arabic transliteration when it makes sense.
4. A few common misspellings of the ORIGINAL word as people really mistype it (example: spider -> spaider, spidar). Only realistic mistakes such as swapped letters, a missing or doubled letter, a vowel mistake. Give at most 3, never random letters.

If the answer is already in Arabic: give its common alternative Arabic spellings (ة/ه ending, ى/ي ending, with or without ال), its common English name or spelling if one exists, and a few realistic Arabic misspellings.

Rules:
- Do NOT include variants that differ only by Arabic diacritics, by the hamza forms أ إ آ, by capital letters, by spaces or by punctuation. The game already treats those as the same.
- Do NOT repeat the original word, and do not repeat any alternative.
- Keep every item short (one to three words). No explanations, no numbering, no notes.
- Return at most ${MAX_RETURNED} items in total.
- Reply with JSON only, exactly in this shape: {"aliases": ["...", "..."]}`

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders })
}

// Admin-only tool, so failures include the full technical detail (shown in a window in the dashboard).
function fail(message: string, status: number, detail: string) {
  return jsonResponse({ error: message, detail }, status)
}

// Roughly the game's own matching: lowercase, fold Arabic letter forms, drop diacritics and non-letters.
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

function cleanAliases(raw: unknown, answer: string): string[] {
  const list = Array.isArray(raw) ? raw : []
  const seen = new Set<string>([normalize(answer)])
  const result: string[] = []
  for (const item of list) {
    if (typeof item !== 'string') continue
    const text = item.trim().replace(/\s+/g, ' ')
    if (!text || text.length > MAX_ALIAS_LENGTH || /[,،\n]/.test(text)) continue
    const key = normalize(text)
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(text)
    if (result.length >= MAX_RETURNED) break
  }
  return result
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405)

  const authorization = request.headers.get('Authorization')
  if (!authorization) return jsonResponse({ error: 'Sign in is required.' }, 401)
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  })
  const { data: { user }, error: authError } = await client.auth.getUser()
  if (authError || !user) return jsonResponse({ error: 'Invalid session.' }, 401)

  // Only admins may spend the AI quota.
  const { data: isAdmin, error: adminError } = await client.rpc('is_admin')
  if (adminError || isAdmin !== true) return jsonResponse({ error: 'Admins only.' }, 403)

  const apiKey = Deno.env.get('GROQ_API_KEY')
  if (!apiKey) return jsonResponse({ error: 'The AI key is not set up yet.' }, 500)

  let answer = ''
  try {
    const body = await request.json() as { answer?: unknown }
    answer = typeof body.answer === 'string' ? body.answer.trim() : ''
  } catch {
    return jsonResponse({ error: 'Invalid request.' }, 400)
  }
  if (!answer || answer.length > MAX_ALIAS_LENGTH) return jsonResponse({ error: 'Invalid answer.' }, 400)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const model = await chooseModel(apiKey)
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 2000, // thinking models spend tokens before the answer
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: JSON.stringify({ answer }) },
        ],
      }),
    })
    if (response.status === 429) {
      return fail('The AI limit was reached. Try again in a minute.', 429, `HTTP 429 (model: ${model})\n${await response.text()}`)
    }
    if (!response.ok) {
      const text = await response.text()
      console.error('AI request failed', response.status, text)
      return fail('The AI request failed.', 502, `HTTP ${response.status} (model: ${model})\n${text}`)
    }
    const data = await response.json() as { choices?: { message?: { content?: string } }[] }
    const content = data.choices?.[0]?.message?.content ?? ''
    let parsed: { aliases?: unknown }
    try {
      parsed = JSON.parse(extractJson(content)) as { aliases?: unknown }
    } catch {
      return fail('The AI gave an unusable reply. Try again.', 502, `The reply was not valid JSON (model: ${model}). Reply:\n${content}`)
    }
    return jsonResponse({ aliases: cleanAliases(parsed.aliases, answer) })
  } catch (error) {
    console.error('suggest-aliases error', error)
    return fail('The AI request could not be completed.', 502, String(error instanceof Error ? `${error.name}: ${error.message}` : error))
  } finally {
    clearTimeout(timer)
  }
})
