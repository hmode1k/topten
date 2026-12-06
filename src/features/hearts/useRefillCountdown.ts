import { useEffect, useState } from 'react'

// Hours and minutes only, rounded up to the next minute (for example 5:42), so it never shows 0:00 early.
export function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = String(totalMinutes % 60).padStart(2, '0')
  return `${hours}:${minutes}`
}

/** Time left until the hearts refill, ticking every second; reads the hearts again when it reaches zero. */
export function useRefillCountdown(refillAt: number | null, refreshHearts: () => Promise<unknown>): number | null {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (refillAt === null) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [refillAt])
  const remaining = refillAt === null ? null : refillAt - now
  const finished = remaining !== null && remaining <= 0
  useEffect(() => {
    if (finished) void refreshHearts()
  }, [finished, refreshHearts])
  return remaining === null ? null : Math.max(0, remaining)
}
