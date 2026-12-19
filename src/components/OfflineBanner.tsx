import { useEffect, useState } from 'react'

const CHECK_INTERVAL_OFFLINE_MS = 5_000
const CHECK_INTERVAL_STUCK_MS = 15_000

/**
 * The browser's own online flag (navigator.onLine) can get stuck on "offline", for example after a VPN is switched
 * on or off, even though the connection works. So when it says offline we make a tiny real request to our own site
 * and only show the bar if that request fails. Any answer from the server (even an error page) counts as online.
 */
async function reachedServer(): Promise<boolean> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6_000)
  try {
    await fetch(`/favicon.svg?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store', signal: controller.signal })
    return true
  } catch {
    return false
  } finally {
    window.clearTimeout(timer)
  }
}

/** A thin bar at the top while the device has no connection. */
function OfflineBanner() {
  const [online, setOnline] = useState(true)

  useEffect(() => {
    let cancelled = false
    let timer = 0

    const check = async () => {
      window.clearTimeout(timer)
      if (navigator.onLine) {
        if (!cancelled) setOnline(true)
        return
      }
      const reached = await reachedServer()
      if (cancelled) return
      setOnline(reached)
      // While the browser still says offline, keep checking (more slowly when the connection actually works).
      timer = window.setTimeout(check, reached ? CHECK_INTERVAL_STUCK_MS : CHECK_INTERVAL_OFFLINE_MS)
    }

    const trigger = () => { void check() }
    void check()
    window.addEventListener('online', trigger)
    window.addEventListener('offline', trigger)
    window.addEventListener('focus', trigger)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('online', trigger)
      window.removeEventListener('offline', trigger)
      window.removeEventListener('focus', trigger)
    }
  }, [])

  if (online) return null
  return <div className="offline-banner" dir="rtl" lang="ar" role="status">لا يوجد اتصال بالإنترنت</div>
}

export default OfflineBanner
