import { useEffect, useState } from 'react'
import { avatarSeed } from './catalog'

const cache = new Map<string, string>()
let generator: Promise<typeof import('./dicebear')> | null = null

/** The picture (a data address) for an avatar id, or null while it is being prepared or if it cannot be made. */
export function useAvatarImage(avatarId: string | null): string | null {
  const [, setVersion] = useState(0)

  useEffect(() => {
    if (!avatarId || cache.has(avatarId)) return
    const seed = avatarSeed(avatarId)
    if (!seed) return
    let cancelled = false
    generator ??= import('./dicebear')
    generator
      .then((module) => {
        if (!cache.has(avatarId)) cache.set(avatarId, module.avatarDataUri(seed))
        if (!cancelled) setVersion((value) => value + 1)
      })
      .catch((error: unknown) => {
        console.error('Could not draw the avatar:', error)
        generator = null
      })
    return () => { cancelled = true }
  }, [avatarId])

  return avatarId ? cache.get(avatarId) ?? null : null
}
