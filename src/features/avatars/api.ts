import { supabase } from '../../lib/supabase'

export type AvatarRule = {
  id: string
  unlock_type: 'free' | 'best_streak' | 'wins'
  unlock_value: number
  unlocked: boolean
}

export type AvatarState = {
  selected: string
  best_streak: number
  wins: number
  avatars: AvatarRule[]
}

export async function fetchAvatarState(): Promise<AvatarState> {
  const { data, error } = await supabase.rpc('get_avatar_state')
  if (error) throw new Error(error.message)
  return data as AvatarState
}

export async function saveAvatar(avatarId: string): Promise<void> {
  const { error } = await supabase.rpc('set_avatar', { p_avatar_id: avatarId })
  if (error) throw new Error(error.message)
}
