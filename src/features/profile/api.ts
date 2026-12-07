import { supabase } from '../../lib/supabase'
import { buildOverview, type RecentGame, type OverviewRow, type ProfileOverview } from './overview'
import { calculateStats, type ProfileStats, type ProgressRow } from './stats'

export async function fetchProfileStats(): Promise<ProfileStats> {
  const { data, error } = await supabase
    .from('challenge_progress')
    .select('games_played, losses, has_won')
  if (error) throw new Error(error.message)
  return calculateStats((data ?? []) as ProgressRow[])
}

export async function fetchProfileOverview(): Promise<ProfileOverview> {
  const { data, error } = await supabase.rpc('get_profile_overview', { p_days: 14 })
  if (error) throw new Error(error.message)
  return buildOverview(data as OverviewRow)
}

export async function fetchRecentGames(): Promise<RecentGame[]> {
  const { data, error } = await supabase.rpc('get_recent_games', { p_limit: 3 })
  if (error) throw new Error(error.message)
  return (data ?? []) as RecentGame[]
}

export type WinStreaks = { current: number; best: number }

export async function fetchWinStreaks(): Promise<WinStreaks> {
  const { data, error } = await supabase.rpc('get_win_streaks')
  if (error) throw new Error(error.message)
  return data as WinStreaks
}
