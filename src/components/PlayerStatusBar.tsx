import { useAuth } from '../auth/AuthContext'
import { useHearts } from '../features/hearts/HeartsContext'
import { formatCountdown, useRefillCountdown } from '../features/hearts/useRefillCountdown'
import AccountControl from './AccountControl'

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
