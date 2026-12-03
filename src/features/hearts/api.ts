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

export async function beginAdReward(): Promise<string> {
  const { data, error } = await supabase.functions.invoke('rewarded-ad', { body: { action: 'start' } })
  if (error || !data?.session_id) throw new Error(error?.message ?? 'تعذّر بدء الإعلان.')
  return data.session_id as string
}

export async function claimAdReward(sessionId: string): Promise<number> {
  const { data, error } = await supabase.functions.invoke('rewarded-ad', { body: { action: 'claim', session_id: sessionId } })
  if (error || typeof data?.hearts !== 'number') throw new Error(error?.message ?? data?.error ?? 'تعذّر إضافة القلب.')
  return data.hearts
}
