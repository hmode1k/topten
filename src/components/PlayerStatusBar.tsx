import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { fetchPlayerHearts } from '../features/hearts/api'
import AccountControl from './AccountControl'

function PlayerStatusBar() {
  const { user } = useAuth()
  const [hearts, setHearts] = useState<0 | 1 | 2 | 3 | null>(null)
  const [firstHeartLostAt, setFirstHeartLostAt] = useState<string | null>(null)
  const [resetCountdown, setResetCountdown] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const userId = user?.id

  useEffect(() => {
    let current = true
    setHearts(null)
    setFirstHeartLostAt(null)
    setLoadFailed(false)
    if (!userId) return () => { current = false }

    fetchPlayerHearts()
      .then((snapshot) => {
        if (!current) return
        setHearts(snapshot.hearts)
        setFirstHeartLostAt(snapshot.first_heart_lost_at)
      })
      .catch((error: unknown) => {
        console.error('Could not load player hearts:', error)
        if (current) setLoadFailed(true)
      })

    return () => { current = false }
  }, [userId])

  useEffect(() => {
    if (!firstHeartLostAt) {
      setResetCountdown('')
      return
    }

    const resetAt = Date.parse(firstHeartLostAt) + 12 * 60 * 60 * 1000
    if (!Number.isFinite(resetAt)) {
      setResetCountdown('')
      return
    }

    let refreshStarted = false
    let refreshRetry: number | undefined
    const updateCountdown = () => {
      const remaining = resetAt - Date.now()
      if (remaining <= 0) {
        setResetCountdown('00:00:00')
        if (!refreshStarted) {
          refreshStarted = true
          fetchPlayerHearts()
            .then((snapshot) => {
              setHearts(snapshot.hearts)
              setFirstHeartLostAt(snapshot.first_heart_lost_at)
            })
            .catch((error: unknown) => console.error('Could not refresh player hearts:', error))
            .finally(() => {
              refreshRetry = window.setTimeout(() => {
                refreshStarted = false
                updateCountdown()
              }, 30_000)
            })
        }
        return
      }

      const totalSeconds = Math.floor(remaining / 1000)
      const hours = Math.floor(totalSeconds / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60
      setResetCountdown([hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':'))
    }

    updateCountdown()
    const interval = window.setInterval(updateCountdown, 1000)
    return () => {
      window.clearInterval(interval)
      window.clearTimeout(refreshRetry)
    }
  }, [firstHeartLostAt])

  const metadataName = user?.user_metadata?.display_name
  const displayName = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim()
    : user?.email?.split('@')[0] || 'ضيف'

  return (
    <section aria-label="حالة اللاعب" className="home-player-status" dir="rtl">
      <AccountControl />
      <div className="home-player-status__details">
        <span className="home-player-status__name" title={displayName}>{displayName}</span>
        <div className="home-player-status__meter">
          {hearts === null ? (
            <span aria-label={loadFailed ? 'تعذّر تحميل القلوب' : 'جارٍ تحميل القلوب'} className="home-player-status__loading" />
          ) : (
            <img
              alt={`${hearts} من 3 قلوب`}
              className="home-player-status__hearts"
              src={`/assets/hearts-${hearts}.png`}
            />
          )}
          <span className="home-player-status__reset" dir="ltr" lang="en">
            Reset in: {resetCountdown || '—'}
          </span>
        </div>
      </div>
    </section>
  )
}

export default PlayerStatusBar
