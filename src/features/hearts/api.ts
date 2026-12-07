import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'

export type PlayerHeartSnapshot = {
  hearts: 0 | 1 | 2 | 3
  first_heart_lost_at: string | null
}

export async function fetchPlayerHearts(): Promise<PlayerHeartSnapshot> {
  const { data, error } = await supabase.rpc('get_player_hearts')
  if (error) throw new Error(error.message)

  const snapshot = data as PlayerHeartSnapshot
  if (!snapshot || ![0, 1, 2, 3].includes(snapshot.hearts)) {
    throw new Error('تعذّر قراءة رصيد القلوب.')
  }
  return snapshot
}

export async function abandonChallengeRun(runId: string): Promise<void> {
  const { error } = await supabase.rpc('abandon_challenge_run', { p_run_id: runId })
  if (error) throw new Error(error.message)
}

const AD_ERROR_MESSAGES: Record<string, string> = {
  'Daily ad reward limit reached.': 'وصلت إلى الحد اليومي للقلوب من الإعلانات. جرّب غداً.',
  'Ad watch time is too short.': 'يجب مشاهدة الإعلان لمدة أطول قبل الحصول على القلب.',
  'Reward session expired.': 'انتهت جلسة الإعلان. افتح إعلاناً جديداً.',
  'Reward session is invalid or already used.': 'تم احتساب هذا الإعلان من قبل. افتح إعلاناً جديداً.',
  'Hearts are already full.': 'قلوبك كاملة أصلاً.',
  'Sign in is required.': 'يجب تسجيل الدخول أولاً.',
}

// A failed edge function call only says "non-2xx status code"; the real reason is in the response body.
async function adErrorMessage(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: unknown }
      if (typeof body.error === 'string') return AD_ERROR_MESSAGES[body.error] ?? body.error
    } catch {
      // The body was not JSON; fall through to the fallback.
    }
  }
  return fallback
}

export async function beginAdReward(): Promise<string> {
  const { data, error } = await supabase.functions.invoke('rewarded-ad', { body: { action: 'start' } })
  if (error) throw new Error(await adErrorMessage(error, 'تعذّر بدء الإعلان.'))
  if (!data?.session_id) throw new Error('تعذّر بدء الإعلان.')
  return data.session_id as string
}

export async function claimAdReward(sessionId: string): Promise<number> {
  const { data, error } = await supabase.functions.invoke('rewarded-ad', { body: { action: 'claim', session_id: sessionId } })
  if (error) throw new Error(await adErrorMessage(error, 'تعذّر إضافة القلب.'))
  if (typeof data?.hearts !== 'number') throw new Error(data?.error ?? 'تعذّر إضافة القلب.')
  return data.hearts
}
