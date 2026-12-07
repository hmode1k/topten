import { useEffect, useState } from 'react'

// Hours, minutes and seconds (for example 1:59:59), rounded up to the next second so it never shows 0:00:00 early.
// The hours show because a heart takes 2 hours: without them 59:59 would look like minutes.
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}

/** Time left until the next heart, ticking every second; reads the hearts again when it reaches zero. */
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
  // At zero, read the hearts now, and again every few seconds until the server shows the new heart
  // (this device's clock can run a little ahead of the server's).
  useEffect(() => {
    if (!finished) return
    void refreshHearts()
    const id = window.setInterval(() => void refreshHearts(), 10_000)
    return () => window.clearInterval(id)
  }, [finished, refreshHearts])
  return remaining === null ? null : Math.max(0, remaining)
}
