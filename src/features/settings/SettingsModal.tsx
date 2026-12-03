import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import AuthDialog from '../auth/AuthDialog'
import { setSoundEnabled, useSoundEnabled } from './soundSettings'
import './settings.css'

type SettingsModalProps = {
  onClose: () => void
}

type View = 'main' | 'terms' | 'privacy'

const LEGAL_TITLES: Record<'terms' | 'privacy', string> = {
  terms: 'شروط الاستخدام',
  privacy: 'سياسة الخصوصية',
}

function SettingsModal({ onClose }: SettingsModalProps) {
  const { user } = useAuth()
  const soundOn = useSoundEnabled()
  const [view, setView] = useState<View>('main')
  const [showAuth, setShowAuth] = useState(false)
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
        <section aria-labelledby="settings-title" aria-modal="true" className="auth-dialog settings-dialog" dir="rtl" lang="ar" role="dialog">
          {view === 'main' ? (
            <>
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
                <button
                  aria-checked={soundOn}
                  className={`settings-switch${soundOn ? ' is-on' : ''}`}
                  onClick={() => setSoundEnabled(!soundOn)}
                  role="switch"
                  type="button"
                >
                  <span>{soundOn ? 'مفعّل' : 'مغلق'}</span>
                  <span aria-hidden="true" className="settings-switch__knob" />
                </button>
              </div>

              <div className="settings-links">
                <button className="settings-link" onClick={() => setView('terms')} type="button">شروط الاستخدام</button>
                <button className="settings-link" onClick={() => setView('privacy')} type="button">سياسة الخصوصية</button>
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
            </>
          ) : (
            <>
              <button aria-label="رجوع" className="auth-dialog__close" onClick={() => setView('main')} type="button">‹</button>
              <div className="auth-dialog__header">
                <h2 id="settings-title">{LEGAL_TITLES[view]}</h2>
              </div>
              {/* Placeholder: the real text is added with the legal pages (see docs/TODO.md item 6). */}
              <p className="settings-legal">النص الرسمي لـ{LEGAL_TITLES[view]} رح ينضاف هون قبل الإطلاق.</p>
            </>
          )}
        </section>
      </div>
      {showAuth && isGuest && user && (
        <AuthDialog initialView="form" onClose={() => setShowAuth(false)} user={user} />
      )}
    </>
  )
}

export default SettingsModal
