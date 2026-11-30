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
