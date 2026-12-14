import { useState, type CSSProperties } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { supabase } from '../../lib/supabase'
import { SUPPORT_EMAIL } from '../../lib/support'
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
  const [signingOut, setSigningOut] = useState(false)
  const isGuest = !user || user.is_anonymous === true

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
        </section>
      </div>
      {showReport && <ReportDialog onClose={() => setShowReport(false)} />}
      {showAuth && isGuest && user && (
        <AuthDialog initialView="form" onClose={() => setShowAuth(false)} user={user} />
      )}
    </>
  )
}

export default SettingsModal
