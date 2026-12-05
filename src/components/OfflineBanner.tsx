import { useEffect, useState } from 'react'

/** A thin bar at the top while the device has no connection. */
function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  if (online) return null
  return <div className="offline-banner" dir="rtl" lang="ar" role="status">لا يوجد اتصال بالإنترنت</div>
}

export default OfflineBanner
