import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders })
}

// The only database messages the app knows how to show (it translates them). Anything else is replaced by a plain
// message, so database or internal error text never reaches the player.
const KNOWN_ERRORS = new Set([
  'Sign in is required.',
  'Reward session is invalid or already used.',
  'Ad watch time is too short.',
  'Reward session expired.',
  'Hearts are already full.',
])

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
  let body: { action?: string; session_id?: string }
  try {
    body = await request.json() as { action?: string; session_id?: string }
  } catch {
    return jsonResponse({ error: 'Invalid request.' }, 400)
  }
  try {
    if (body.action === 'start') {
      const { data, error } = await client.rpc('start_ad_reward_session')
      if (error) throw error
      return jsonResponse({ session_id: data })
    }
    if (body.action === 'claim' && typeof body.session_id === 'string' && body.session_id) {
      const { data, error } = await client.rpc('claim_ad_heart', { p_session_id: body.session_id })
      if (error) throw error
      return jsonResponse({ hearts: data })
    }
    return jsonResponse({ error: 'Invalid request.' }, 400)
  } catch (error) {
    // Database errors are plain objects with a message, not Error instances, so read the message from either.
    const message = typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : ''
    if (KNOWN_ERRORS.has(message)) return jsonResponse({ error: message }, 400)
    console.error('rewarded-ad failed:', message)
    return jsonResponse({ error: 'Reward request failed.' }, 500)
  }
})
