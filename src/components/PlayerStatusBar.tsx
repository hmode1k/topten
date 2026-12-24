import { useAuth } from '../auth/AuthContext'
import AvatarImage from '../features/avatars/AvatarImage'
import { useAvatars } from '../features/avatars/AvatarContext'
import { useHearts } from '../features/hearts/HeartsContext'
import { formatCountdown, useRefillCountdown } from '../features/hearts/useRefillCountdown'
import AccountControl from './AccountControl'

type PlayerStatusBarProps = {
  onOpenProfile: () => void
  /** Given only to guests: shows a "log in" button under the card. */
  onLogin?: () => void
}

function PlayerStatusBar({ onOpenProfile, onLogin }: PlayerStatusBarProps) {
  const { user } = useAuth()
  const { avatarId } = useAvatars()
  const { hearts, loadFailed, refillAt, refreshHearts } = useHearts()
  const remaining = useRefillCountdown(refillAt, refreshHearts)

  const metadataName = user?.user_metadata?.display_name
  // user_metadata is editable by the player, so treat it as display text only and cap its length.
  const displayName = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim().slice(0, 30)
    : user?.email?.split('@')[0] || 'ضيف'

  return (
    <div className="home-player-corner" data-tour="profile">
    <button aria-label="الملف الشخصي" className="home-player-status" dir="rtl" onClick={onOpenProfile} type="button">
      {avatarId ? (
        <div aria-hidden="true" className="account-control account-control--profile">
          <AvatarImage avatarId={avatarId} />
        </div>
      ) : (
        <AccountControl />
      )}
      <div className="home-player-status__details">
        <span className="home-player-status__name" title={displayName}>{displayName}</span>
        <div className="home-player-status__meter" data-tour="hearts">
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
                  title="الوقت المتبقي للقلب التالي"
                >
                  <span className="sr-only">الوقت المتبقي للقلب التالي: </span>
                  <span aria-hidden="true" className="home-player-status__clock" />
                  {formatCountdown(remaining)}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </button>
    {onLogin && (
      <button className="home-login-button" onClick={onLogin} type="button">
        تسجيل الدخول
      </button>
    )}
    </div>
  )
}

export default PlayerStatusBar
