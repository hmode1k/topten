import { supabase } from '../../lib/supabase'
import { buildDays, buildOverview, type RoadmapDay, type RecentGame, type OverviewRow, type ProfileOverview } from './overview'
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

export type NameChangeStatus = { is_guest: boolean; can_change: boolean; next_change_at: string | null }

export async function fetchNameChangeStatus(): Promise<NameChangeStatus> {
  const { data, error } = await supabase.rpc('get_name_change_status')
  if (error) throw new Error(error.message)
  return data as NameChangeStatus
}

export async function changeDisplayName(name: string): Promise<void> {
  const { error } = await supabase.rpc('change_display_name', { p_name: name })
  if (error) throw new Error(error.message)
  // Reload the signed-in player so the new name shows everywhere at once.
  const { error: refreshError } = await supabase.auth.refreshSession()
  if (refreshError) console.error('Could not refresh the session after the name change:', refreshError.message)
}

export type DailyCalendar = { today: string; days: RoadmapDay[]; firstPlayDate: string | null }

/** The days from `from` to `to` (YYYY-MM-DD, at most 62) with the daily results; `publicId` null means the signed-in player. */
export async function fetchDailyCalendar(from: string, to: string, publicId: number | null): Promise<DailyCalendar | null> {
  const { data, error } = await supabase.rpc('get_daily_calendar', { p_from: from, p_to: to, p_public_id: publicId })
  if (error) throw new Error(error.message)
  if (!data) return null
  const row = data as { today: string; first_play_date: string | null; days: { date: string; wins: number; losses: number; title?: string | null }[] }
  return { today: row.today, firstPlayDate: row.first_play_date, days: buildDays(row.days, row.today, row.first_play_date) }
}
