import { supabase } from '../../lib/supabase'
import type { WinStreaks } from '../profile/api'
import { buildOverview, type OverviewRow, type ProfileOverview, type RecentGame } from '../profile/overview'
import type { ProfileStats } from '../profile/stats'

export type PublicProfile = {
  publicId: number
  name: string
  avatarId: string | null
  joinedAt: string
  /** All-time leaderboard place; null if the player has not solved a challenge yet. */
  rank: number | null
  stats: ProfileStats
  winStreaks: WinStreaks
  overview: ProfileOverview
  recentGames: RecentGame[]
}

type PublicProfileRow = {
  public_id: number
  name: string
  avatar_id: string | null
  joined_at: string
  rank: number | null
  stats: { played: number; won: number; lost: number }
  win_streaks: WinStreaks
  overview: OverviewRow
  recent_games: RecentGame[]
}

/** The player with this public number, or null when there is no such (visible) player. */
export async function fetchPublicProfile(publicId: number): Promise<PublicProfile | null> {
  const { data, error } = await supabase.rpc('get_public_profile', { p_public_id: publicId })
  if (error) throw new Error(error.message)
  if (!data) return null
  const row = data as PublicProfileRow
  const { played, won, lost } = row.stats
  return {
    publicId: row.public_id,
    name: row.name,
    avatarId: row.avatar_id,
    joinedAt: row.joined_at,
    rank: row.rank,
    stats: { played, won, lost, winRate: played > 0 ? Math.min(100, Math.round((won / played) * 100)) : 0 },
    winStreaks: row.win_streaks,
    overview: buildOverview(row.overview),
    recentGames: row.recent_games ?? [],
  }
}

/** "/user/20" -> 20; anything else -> null. */
export function parsePlayerPath(pathname: string): number | null {
  const match = /^\/user\/(\d{1,12})\/?$/.exec(pathname)
  return match ? Number(match[1]) : null
}
