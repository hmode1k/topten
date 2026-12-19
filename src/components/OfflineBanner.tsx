import { useEffect, useState } from 'react'

const PING_TIMEOUT_MS = 10_000
const RECHECK_WHILE_OFFLINE_MS = 5_000
const RECHECK_WHILE_FLAG_STUCK_MS = 30_000

/**
 * A real check that our own site can be reached. Any answer from the server counts as online.
 * The browser's own flag (navigator.onLine) is NOT trusted anywhere in the app: it can get stuck on "offline",
 * for example after a VPN is switched on or off, even though the connection works.
 */
async function reachedServer(): Promise<boolean> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), PING_TIMEOUT_MS)
  try {
    await fetch(`/favicon.svg?ping=${Date.now()}`, { cache: 'no-store', signal: controller.signal })
    return true
  } catch {
    return false
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * A thin bar at the top, only while real requests to the site fail. The browser's online/offline events are just a
 * hint to check; the bar appears only after two failed checks in a row, so one slow or dropped request does not flash it.
 */
function OfflineBanner() {
  const [online, setOnline] = useState(true)

  useEffect(() => {
    let cancelled = false
    let running = false
    let shown = false
    let timer = 0

    const check = async () => {
      if (running) return
      running = true
      window.clearTimeout(timer)
      let reached = await reachedServer()
      if (!reached && !cancelled) reached = await reachedServer()
      running = false
      if (cancelled) return
      shown = !reached
      setOnline(reached)
      if (!reached) timer = window.setTimeout(check, RECHECK_WHILE_OFFLINE_MS)
      // The flag says offline but the site answers: look again now and then, in case the connection really drops.
      else if (!navigator.onLine) timer = window.setTimeout(check, RECHECK_WHILE_FLAG_STUCK_MS)
    }

    const trigger = () => { void check() }
    const onFocus = () => { if (shown || !navigator.onLine) void check() }
    if (!navigator.onLine) void check()
    window.addEventListener('online', trigger)
    window.addEventListener('offline', trigger)
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('online', trigger)
      window.removeEventListener('offline', trigger)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  if (online) return null
  return <div className="offline-banner" dir="rtl" lang="ar" role="status">لا يوجد اتصال بالإنترنت</div>
}

export default OfflineBanner
