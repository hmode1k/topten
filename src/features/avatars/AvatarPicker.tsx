import { useState } from 'react'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '../../lib/errors'
import AvatarImage from './AvatarImage'
import { useAvatars } from './AvatarContext'
import type { AvatarRule } from './api'
import './avatars.css'

type AvatarPickerProps = { onClose: () => void }

function lockText(rule: AvatarRule): string {
  if (rule.unlock_type === 'best_streak') return `سلسلة ${rule.unlock_value} أيام`
  if (rule.unlock_type === 'wins') return `${rule.unlock_value} فوز`
  return ''
}

/** A window to choose the player's avatar. Locked ones show what unlocks them. */
function AvatarPicker({ onClose }: AvatarPickerProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const { avatarId, state, failed, chooseAvatar, refreshAvatars } = useAvatars()
  const [retrying, setRetrying] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function pick(rule: AvatarRule) {
    if (!rule.unlocked || savingId) return
    if (rule.id === avatarId) {
      onClose()
      return
    }
    setSavingId(rule.id)
    setError('')
    try {
      await chooseAvatar(rule.id)
      onClose()
    } catch (caught) {
      setError(isNetworkError(caught) ? NETWORK_ERROR_MESSAGE : 'تعذّر حفظ الصورة. جرّب مرة ثانية.')
      setSavingId(null)
    }
  }

  async function retry() {
    setRetrying(true)
    await refreshAvatars()
    setRetrying(false)
  }

  const unlockedCount = state?.avatars.filter((rule) => rule.unlocked).length ?? 0

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="avatar-picker-title"
        aria-modal="true"
        className="avatar-picker"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <button aria-label="إغلاق" className="avatar-picker__close" onClick={onClose} type="button">×</button>
        <h2 id="avatar-picker-title">اختر صورتك</h2>
        {state ? (
          <>
            <p className="avatar-picker__count">مفتوح: {unlockedCount} من {state.avatars.length}</p>
            <ul className="avatar-picker__grid">
              {state.avatars.map((rule) => (
                <li key={rule.id}>
                  <button
                    aria-label={rule.unlocked ? `صورة ${rule.id}` : `مقفلة: ${lockText(rule)}`}
                    aria-pressed={rule.id === avatarId}
                    className={`avatar-tile${rule.id === avatarId ? ' is-selected' : ''}${rule.unlocked ? '' : ' is-locked'}`}
                    disabled={!rule.unlocked || savingId !== null}
                    onClick={() => void pick(rule)}
                    type="button"
                  >
                    <AvatarImage avatarId={rule.id} className="avatar-tile__image" />
                    {!rule.unlocked && (
                      <span className="avatar-tile__lock">
                        <span aria-hidden="true" className="avatar-tile__padlock" />
                        <span>{lockText(rule)}</span>
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : failed && !retrying ? (
          <>
            <p className="avatar-picker__error">تعذّر تحميل الصور.</p>
            <button className="auth-secondary" onClick={() => void retry()} type="button">إعادة المحاولة</button>
          </>
        ) : (
          <p className="avatar-picker__count">جارٍ التحميل…</p>
        )}
        {error && <p aria-live="polite" className="avatar-picker__error">{error}</p>}
      </section>
    </div>
  )
}

export default AvatarPicker
