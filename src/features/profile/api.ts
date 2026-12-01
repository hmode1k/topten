import { supabase } from '../../lib/supabase'
import { calculateStats, type ProfileStats, type ProgressRow } from './stats'

export async function fetchProfileStats(): Promise<ProfileStats> {
  const { data, error } = await supabase
    .from('challenge_progress')
    .select('games_played, losses, has_won')
  if (error) throw new Error(error.message)
  return calculateStats((data ?? []) as ProgressRow[])
}
