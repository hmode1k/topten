import { supabase } from '../../lib/supabase'

export type LeaderboardPeriod = 'weekly' | 'all'

export type LeaderboardEntry = {
  rank: number
  score: number
  name: string
  avatar_id: string | null
  /** The number used in the player's /user/<number> link; null if it could not be read. */
  public_id: number | null
  is_me: boolean
}

export type Leaderboard = {
  period: LeaderboardPeriod
  /** When the weekly board starts over (ISO time); null for the all-time board. */
  resets_at: string | null
  total: number
  entries: LeaderboardEntry[]
  /** The signed-in player's own place, or null if they have no account or no solved challenge yet. */
  me: LeaderboardEntry | null
}

export async function fetchLeaderboard(period: LeaderboardPeriod): Promise<Leaderboard> {
  const { data, error } = await supabase.rpc('get_leaderboard', { p_period: period, p_limit: 50 })
  if (error) throw new Error(error.message)
  return data as Leaderboard
}
