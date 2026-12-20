import { useEffect, useState, type CSSProperties } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { supabase } from '../../lib/supabase'
import { SUPPORT_EMAIL } from '../../lib/support'
import { cancelAccountDeletion, fetchAccountDeletion, formatDeletionDate, type AccountDeletion } from '../account/api'
import DeleteAccountDialog from '../account/DeleteAccountDialog'
import AboutDialog from '../about/AboutDialog'
import '../about/about.css'
import AuthDialog from '../auth/AuthDialog'
import ReportDialog from '../reports/ReportDialog'
import { setVolume, useVolume } from './soundSettings'
import './settings.css'

type SettingsModalProps = {
  onClose: () => void
}

function SettingsModal({ onClose }: SettingsModalProps) {
  const { user } = useAuth()
  const dialogRef = useDialogFocus<HTMLElement>()
  const volume = useVolume()
  const [showAuth, setShowAuth] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [showAbout, setShowAbout] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const isGuest = !user || user.is_anonymous === true
  // Account deletion: null until loaded (and for guests, who cannot delete).
  const [deletion, setDeletion] = useState<AccountDeletion | null>(null)
  const [showDelete, setShowDelete] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [deletionError, setDeletionError] = useState('')
  const userId = user?.id

  useEffect(() => {
    if (isGuest) return
    let current = true
    fetchAccountDeletion()
      .then((value) => { if (current) setDeletion(value) })
      .catch((error: unknown) => console.error('Could not load the account deletion status:', error))
    return () => { current = false }
  }, [isGuest, userId])

  async function handleCancelDeletion() {
    setCancelling(true)
    setDeletionError('')
    try {
      await cancelAccountDeletion()
      setDeletion((old) => (old ? { ...old, deleteAt: null } : old))
    } catch (error) {
      setDeletionError(error instanceof Error ? error.message : 'تعذّر إلغاء الحذف. جرّب مرة أخرى.')
    } finally {
      setCancelling(false)
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Could not sign out:', error.message)
      setSigningOut(false)
      return
    }
    onClose()
  }

  return (
    <>
      <div
        className="auth-overlay"
        onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
        role="presentation"
      >
        <section ref={dialogRef} aria-labelledby="settings-title" aria-modal="true" className="auth-dialog settings-dialog" dir="rtl" lang="ar" role="dialog">
          <button aria-label="إغلاق" className="auth-dialog__close" onClick={onClose} type="button">×</button>
          <div className="auth-dialog__header">
            <h2 id="settings-title">الإعدادات</h2>
          </div>

          <div className="settings-group">
            <h3>اللغة</h3>
            <div className="settings-languages">
              <button aria-pressed="true" className="settings-choice is-selected" type="button">العربية</button>
              <button className="settings-choice" disabled type="button">
                English <small>قريباً</small>
              </button>
            </div>
          </div>

          <div className="settings-group">
            <h3>الصوت</h3>
            <div className="settings-volume">
              <input
                aria-label="مستوى الصوت"
                aria-valuetext={volume === 0 ? 'مغلق' : `${volume}%`}
                className="settings-volume__slider"
                max={100}
                min={0}
                onChange={(event) => setVolume(Number(event.target.value))}
                step={5}
                style={{ '--volume': `${volume}%` } as CSSProperties}
                type="range"
                value={volume}
              />
              <output className="settings-volume__value">{volume === 0 ? 'مغلق' : `${volume}%`}</output>
            </div>
          </div>

          <div className="settings-links">
            <button className="settings-link" onClick={() => setShowReport(true)} type="button">الإبلاغ عن مشكلة</button>
            {SUPPORT_EMAIL ? (
              <a className="settings-link" href={`mailto:${SUPPORT_EMAIL}`}>تواصل مع الدعم</a>
            ) : null}
          </div>
          {SUPPORT_EMAIL ? <p className="settings-support-address" dir="ltr">{SUPPORT_EMAIL}</p> : null}

          <div className="settings-links">
            <button className="settings-link" onClick={() => setShowAbout(true)} type="button">عن اللعبة</button>
          </div>

          <div className="settings-links">
            <a className="settings-link" href="/terms.html" rel="noopener" target="_blank">شروط الاستخدام</a>
            <a className="settings-link" href="/privacy.html" rel="noopener" target="_blank">سياسة الخصوصية</a>
          </div>

          {isGuest ? (
            <button className="pixel-button settings-account settings-account--login" onClick={() => setShowAuth(true)} type="button">
              تسجيل الدخول / حساب جديد
            </button>
          ) : (
            <button
              className="pixel-button settings-account settings-account--logout"
              disabled={signingOut}
              onClick={handleSignOut}
              type="button"
            >
              تسجيل الخروج
            </button>
          )}

          {!isGuest && deletion && (
            deletion.deleteAt ? (
              <div className="settings-deletion">
                <p>سيُحذف حسابك نهائياً في {formatDeletionDate(deletion.deleteAt)}.</p>
                {deletionError && <p aria-live="polite">{deletionError}</p>}
                <button className="pixel-button settings-account" disabled={cancelling} onClick={handleCancelDeletion} type="button">
                  {cancelling ? 'لحظة من فضلك…' : 'إلغاء الحذف'}
                </button>
              </div>
            ) : (
              <button className="settings-delete-link" onClick={() => setShowDelete(true)} type="button">حذف الحساب</button>
            )
          )}
        </section>
      </div>
      {showDelete && deletion && (
        <DeleteAccountDialog
          needsPassword={deletion.needsPassword}
          onClose={() => setShowDelete(false)}
          onRequested={(deleteAt) => setDeletion((old) => (old ? { ...old, deleteAt } : old))}
        />
      )}
      {showAbout && <AboutDialog onClose={() => setShowAbout(false)} />}
      {showReport && <ReportDialog onClose={() => setShowReport(false)} />}
      {showAuth && isGuest && user && (
        <AuthDialog onClose={() => setShowAuth(false)} user={user} />
      )}
    </>
  )
}

export default SettingsModal
