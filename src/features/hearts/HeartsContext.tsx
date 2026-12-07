import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { fetchPlayerHearts, type PlayerHeartSnapshot } from './api'

type Hearts = PlayerHeartSnapshot['hearts']

type HeartsContextValue = {
  /** The player's hearts, or null until they have been loaded for the first time. */
  hearts: Hearts | null
  loadFailed: boolean
  /** When the next heart comes back (a time in ms), or null while the hearts are full or not loaded. */
  refillAt: number | null
  /** Reads the hearts from the server again and updates the saved value. Returns what the server said. */
  refreshHearts: () => Promise<PlayerHeartSnapshot | null>
  /** Changes the saved value straight away (for example -1 when a challenge starts); follow with refreshHearts. */
  adjustHearts: (delta: number) => void
  /** Sets the saved value to a number the server just told us. */
  applyHearts: (value: number) => void
  /**
   * Tell the context a challenge run is open. While it is, hearts are not re-read automatically
   * (when the tab comes back), because reading them on the server closes every open run.
   */
  setRunActive: (active: boolean) => void
}

const HeartsContext = createContext<HeartsContextValue | null>(null)

// Hearts are re-read when the tab comes back after this long, in case they refilled or changed elsewhere.
const STALE_AFTER_MS = 60_000
const RETRY_AFTER_MS = 8_000

// One heart comes back every 2 hours (the server decides; see refill_player_hearts). The saved time is when the
// current wait started, so the next heart is due that long after it.
const REFILL_AFTER_MS = 2 * 60 * 60 * 1000

/** Keeps the loss time in step with a local change: set when hearts drop below full, cleared when full. */
function withLossTime(snapshot: PlayerHeartSnapshot, hearts: Hearts): PlayerHeartSnapshot {
  if (hearts === 3) return { hearts, first_heart_lost_at: null }
  // Until the server is read again, the moment of this change stands in for the loss time.
  return { hearts, first_heart_lost_at: snapshot.first_heart_lost_at ?? new Date().toISOString() }
}

function clampHearts(value: number): Hearts {
  return Math.max(0, Math.min(3, Math.round(value))) as Hearts
}

export function HeartsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  // The saved value belongs to one player, so it is never shown after the account changes.
  const [saved, setSaved] = useState<{ userId: string; snapshot: PlayerHeartSnapshot } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const userIdRef = useRef(userId)
  const latestRequest = useRef(0)
  const lastLoadedAt = useRef(0)
  const runActiveRef = useRef(false)

  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  const setRunActive = useCallback((active: boolean) => {
    runActiveRef.current = active
  }, [])

  const refreshHearts = useCallback(async () => {
    const requestUser = userIdRef.current
    if (!requestUser) return null
    const mine = ++latestRequest.current
    try {
      const snapshot = await fetchPlayerHearts()
      // Ignore the answer if a newer change or request happened meanwhile, or the account changed.
      if (mine === latestRequest.current && userIdRef.current === requestUser) {
        setSaved({ userId: requestUser, snapshot })
        setLoadFailed(false)
        lastLoadedAt.current = Date.now()
      }
      return snapshot
    } catch (error) {
      console.error('Could not load player hearts:', error)
      if (mine === latestRequest.current && userIdRef.current === requestUser) setLoadFailed(true)
      return null
    }
  }, [])

  const adjustHearts = useCallback((delta: number) => {
    latestRequest.current += 1 // an older request still in flight must not overwrite this
    setSaved((current) => {
      if (!current || current.userId !== userIdRef.current) return current
      const next = clampHearts(current.snapshot.hearts + delta)
      return { ...current, snapshot: withLossTime(current.snapshot, next) }
    })
  }, [])

  const applyHearts = useCallback((value: number) => {
    latestRequest.current += 1
    setSaved((current) => {
      const owner = userIdRef.current
      if (!owner) return current
      const base = current?.userId === owner ? current.snapshot : { hearts: 3 as Hearts, first_heart_lost_at: null }
      return { userId: owner, snapshot: withLossTime(base, clampHearts(value)) }
    })
  }, [])

  // Load once when a player is known (and again if the account changes).
  useEffect(() => {
    setLoadFailed(false)
    if (userId) void refreshHearts()
  }, [userId, refreshHearts])

  // If the hearts could not be loaded (bad connection), try again every few seconds until they load.
  useEffect(() => {
    if (!loadFailed) return
    const id = window.setInterval(() => {
      if (!runActiveRef.current) void refreshHearts()
    }, RETRY_AFTER_MS)
    return () => window.clearInterval(id)
  }, [loadFailed, refreshHearts])

  useEffect(() => {
    function handleVisibility() {
      if (runActiveRef.current) return // reading the hearts would close the run being played
      if (document.visibilityState === 'visible' && Date.now() - lastLoadedAt.current > STALE_AFTER_MS) {
        void refreshHearts()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [refreshHearts])

  const hearts = saved && saved.userId === userId ? saved.snapshot.hearts : null
  const lostAt = saved && saved.userId === userId ? saved.snapshot.first_heart_lost_at : null
  const lostAtMs = lostAt ? Date.parse(lostAt) : NaN
  const refillAt = hearts !== null && hearts < 3 && !Number.isNaN(lostAtMs) ? lostAtMs + REFILL_AFTER_MS : null
  const value = useMemo(
    () => ({ hearts, loadFailed, refillAt, refreshHearts, adjustHearts, applyHearts, setRunActive }),
    [hearts, loadFailed, refillAt, refreshHearts, adjustHearts, applyHearts, setRunActive],
  )

  return <HeartsContext.Provider value={value}>{children}</HeartsContext.Provider>
}

export function useHearts(): HeartsContextValue {
  const value = useContext(HeartsContext)
  if (!value) throw new Error('useHearts must be used inside HeartsProvider')
  return value
}
