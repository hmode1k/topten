import { supabase } from '../../lib/supabase'

export type PublicProfile = {
  public_id: number
  name: string
  avatar_id: string | null
  joined_at: string
  solved: number
  solved_week: number
  played: number
  lost: number
  /** All-time leaderboard place; null if the player has not solved a challenge yet. */
  rank: number | null
  best_win_streak: number
  best_day_streak: number
  current_day_streak: number
  fastest_win_seconds: number | null
  active_days: number
}

/** The player with this public number, or null when there is no such (visible) player. */
export async function fetchPublicProfile(publicId: number): Promise<PublicProfile | null> {
  const { data, error } = await supabase.rpc('get_public_profile', { p_public_id: publicId })
  if (error) throw new Error(error.message)
  return (data ?? null) as PublicProfile | null
}

/** "/user/20" -> 20; anything else -> null. */
export function parsePlayerPath(pathname: string): number | null {
  const match = /^\/user\/(\d{1,12})\/?$/.exec(pathname)
  return match ? Number(match[1]) : null
}
