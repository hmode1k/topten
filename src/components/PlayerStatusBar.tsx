import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { useHearts } from '../features/hearts/HeartsContext'
import AccountControl from './AccountControl'

// Hours and minutes only, rounded up to the next minute (for example 5:42), so it never shows 0:00 early.
function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = String(totalMinutes % 60).padStart(2, '0')
  return `${hours}:${minutes}`
}

/** Time left until the hearts refill, ticking every second; reads the hearts again when it reaches zero. */
function useRefillCountdown(refillAt: number | null, refreshHearts: () => Promise<unknown>): number | null {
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

type PlayerStatusBarProps = {
  onOpenProfile: () => void
}

function PlayerStatusBar({ onOpenProfile }: PlayerStatusBarProps) {
  const { user } = useAuth()
  const { hearts, loadFailed, refillAt, refreshHearts } = useHearts()
  const remaining = useRefillCountdown(refillAt, refreshHearts)

  const metadataName = user?.user_metadata?.display_name
  // user_metadata is editable by the player, so treat it as display text only and cap its length.
  const displayName = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim().slice(0, 30)
    : user?.email?.split('@')[0] || 'ضيف'

  return (
    <button aria-label="الملف الشخصي" className="home-player-status" dir="rtl" onClick={onOpenProfile} type="button">
      <AccountControl />
      <div className="home-player-status__details">
        <span className="home-player-status__name" title={displayName}>{displayName}</span>
        <div className="home-player-status__meter">
          {hearts === null ? (
            <span
              aria-label={loadFailed ? 'تعذّر تحميل القلوب' : 'جارٍ تحميل القلوب'}
              className={`home-player-status__loading${loadFailed ? ' is-failed' : ''}`}
            >
              {loadFailed ? 'تعذّر التحميل' : ''}
            </span>
          ) : (
            <>
              <img
                alt={`${hearts} من 3 قلوب`}
                className="home-player-status__hearts"
                src={`/assets/hearts-${hearts}.png`}
              />
              {remaining !== null && (
                <span
                  className="home-player-status__timer"
                  dir="ltr"
                  title="الوقت المتبقي حتى تعود القلوب كاملة"
                >
                  <span className="sr-only">الوقت المتبقي حتى تعود القلوب كاملة: </span>
                  <span aria-hidden="true" className="home-player-status__clock" />
                  {formatCountdown(remaining)}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </button>
  )
}

export default PlayerStatusBar
