import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { fetchAvatarState, saveAvatar, type AvatarState } from './api'
import { DEFAULT_AVATAR_ID } from './catalog'

type AvatarContextValue = {
  /** The player's avatar id; the default one if it could not be loaded; null while loading. */
  avatarId: string | null
  /** The library with unlock status (null until loaded). */
  state: AvatarState | null
  /** True when the library could not be loaded (for example no connection). */
  failed: boolean
  chooseAvatar: (avatarId: string) => Promise<void>
  refreshAvatars: () => Promise<void>
}

const AvatarContext = createContext<AvatarContextValue | null>(null)

export function AvatarProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [saved, setSaved] = useState<{ userId: string; state: AvatarState | null; failed: boolean } | null>(null)

  const refreshAvatars = useCallback(async () => {
    if (!userId) return
    try {
      const state = await fetchAvatarState()
      setSaved({ userId, state, failed: false })
    } catch (error) {
      console.error('Could not load avatars:', error)
      setSaved({ userId, state: null, failed: true })
    }
  }, [userId])

  useEffect(() => {
    if (userId) void refreshAvatars()
  }, [userId, refreshAvatars])

  const chooseAvatar = useCallback(async (avatarId: string) => {
    await saveAvatar(avatarId)
    setSaved((current) =>
      current && current.state ? { ...current, state: { ...current.state, selected: avatarId } } : current,
    )
  }, [])

  const mine = saved && saved.userId === userId ? saved : null
  const value = useMemo<AvatarContextValue>(
    () => ({
      avatarId: mine === null ? null : (mine.state?.selected ?? DEFAULT_AVATAR_ID),
      state: mine?.state ?? null,
      failed: mine?.failed ?? false,
      chooseAvatar,
      refreshAvatars,
    }),
    [mine, chooseAvatar, refreshAvatars],
  )

  return <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>
}

export function useAvatars(): AvatarContextValue {
  const value = useContext(AvatarContext)
  if (!value) throw new Error('useAvatars must be used inside AvatarProvider')
  return value
}
