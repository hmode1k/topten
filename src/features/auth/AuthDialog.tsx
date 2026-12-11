import { useState, type FormEvent, type RefObject } from 'react'
import type { AuthError, User } from '@supabase/supabase-js'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { CAPTCHA_ERROR_MESSAGE } from '../../lib/captcha'
import { useCaptcha, type CaptchaStatus } from '../../lib/useCaptcha'
import { isNetworkError, NETWORK_ERROR_MESSAGE } from '../../lib/errors'
import { supabase } from '../../lib/supabase'

type AuthDialogProps = {
  initialView: 'welcome' | 'form'
  user: User | null
  onClose?: () => void
}

type FormMode = 'sign-in' | 'sign-up'

const MIN_PASSWORD_LENGTH = 8
const MAX_DISPLAY_NAME_LENGTH = 20
const ACCEPT_TERMS_ERROR = 'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية لإنشاء حساب.'

// Supabase limits how often the same address can be sent an email.
// These two are good news, not errors: they are shown in green.
const ACCOUNT_CREATED_MESSAGE = 'تم إنشاء الحساب. تحقق من بريدك الإلكتروني لإكمال التسجيل.'
const CONFIRM_LINK_SENT_MESSAGE = 'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتحه لإكمال تسجيل حسابك.'

function noticeClass(message: string): string {
  return message === ACCOUNT_CREATED_MESSAGE || message === CONFIRM_LINK_SENT_MESSAGE ? 'auth-error auth-error--success' : 'auth-error'
}

function resetErrorMessage(error: AuthError): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE
  if (/captcha/i.test(error.message)) return CAPTCHA_ERROR_MESSAGE
  if (error.status === 429 || /rate limit/i.test(error.message)) {
    return 'طلبت رابطاً قبل قليل. انتظر دقيقة ثم جرّب مرة أخرى.'
  }
  return error.message
}

// Messages for the errors players hit when creating an account or linking Google.
function accountErrorMessage(error: AuthError): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE
  if (/captcha/i.test(error.message)) return CAPTCHA_ERROR_MESSAGE
  if (/already (been )?registered|already exists|already linked/i.test(error.message)) {
    return 'هذا الحساب موجود مسبقاً. استخدم تسجيل الدخول بدلاً من إنشاء حساب.'
  }
  return error.message
}

type CaptchaSlotProps = {
  captcha: { slotRef: RefObject<HTMLDivElement | null>; status: CaptchaStatus }
}

/** Where the "are you a robot" check shows (nothing when Turnstile is not set up). */
function CaptchaSlot({ captcha }: CaptchaSlotProps) {
  if (captcha.status === 'off') return null
  return (
    <div className="captcha-slot-wrap">
      <div aria-label="التحقق من أنك لست روبوت" className="captcha-slot" ref={captcha.slotRef} />
    </div>
  )
}

function AuthDialog({ initialView, user, onClose }: AuthDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const [view, setView] = useState<'welcome' | 'form' | 'forgot'>(initialView)
  const [resetSent, setResetSent] = useState(false)
  const [mode, setMode] = useState<FormMode>('sign-in')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // The check shows above the button of the current screen. Upgrading a guest by email is not checked by Supabase.
  const isGuestUser = user?.is_anonymous === true
  const captchaKey = view === 'form' && mode === 'sign-up' && isGuestUser ? '' : `${view}${resetSent ? '-sent' : ''}`
  const captcha = useCaptcha(view === 'forgot' && resetSent ? '' : captchaKey)
  const captchaPending = captcha.status === 'loading'

  async function handleGuest() {
    setBusy(true)
    setError('')
    const captchaToken = captcha.consume()
    if (captcha.status !== 'off' && !captchaToken) {
      setError(CAPTCHA_ERROR_MESSAGE)
      setBusy(false)
      return
    }
    const { error: guestError } = await supabase.auth.signInAnonymously({ options: { captchaToken } })
    if (guestError) setError(accountErrorMessage(guestError))
    setBusy(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mode === 'sign-up' && !accepted) {
      setError(ACCEPT_TERMS_ERROR)
      return
    }
    if (mode === 'sign-up' && password !== confirmPassword) {
      setError('كلمتا السر غير متطابقتين.')
      return
    }
    if (mode === 'sign-up' && password.length < MIN_PASSWORD_LENGTH) {
      setError(`يجب أن تتكون كلمة السر من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`)
      return
    }
    setBusy(true)
    setError('')

    const isGuest = user?.is_anonymous === true
    // updateUser (guest upgrade) is not checked by Supabase's CAPTCHA; the other requests are.
    let captchaToken: string | undefined
    if (!(mode === 'sign-up' && isGuest)) {
      captchaToken = captcha.consume()
      if (captcha.status !== 'off' && !captchaToken) {
        setError(CAPTCHA_ERROR_MESSAGE)
        setBusy(false)
        return
      }
    }
    const response = mode === 'sign-up' && isGuest
      ? await supabase.auth.updateUser({ email, password, data: { display_name: displayName.trim() } })
      : mode === 'sign-up'
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName.trim() }, captchaToken },
          })
        : await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })

    if (response.error) {
      setError(accountErrorMessage(response.error))
    } else if (mode === 'sign-up' && !isGuest && !('session' in response.data && response.data.session)) {
      setError(ACCOUNT_CREATED_MESSAGE)
    } else if (mode === 'sign-up' && isGuest && response.data.user?.new_email) {
      // Upgrading a guest: the email only becomes active after the player opens the confirmation link.
      setError(CONFIRM_LINK_SENT_MESSAGE)
    }
    setBusy(false)
  }

  async function handleForgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const captchaToken = captcha.consume()
    if (captcha.status !== 'off' && !captchaToken) {
      setError(CAPTCHA_ERROR_MESSAGE)
      setBusy(false)
      return
    }
    // The link in the email returns to this site, where the new-password screen opens.
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
      captchaToken,
    })
    if (resetError) setError(resetErrorMessage(resetError))
    else setResetSent(true) // the same message whether or not the address has an account
    setBusy(false)
  }

  function openForgot() {
    setError('')
    setResetSent(false)
    setView('forgot')
  }

  function backToLogin() {
    setError('')
    setView('form')
  }

  async function handleGoogle() {
    if (mode === 'sign-up' && !accepted) {
      setError(ACCEPT_TERMS_ERROR)
      return
    }
    setBusy(true)
    setError('')
    // Only creating an account from a guest links Google to that guest. Signing in must use a normal sign-in,
    // otherwise an existing Google account could never be opened from a guest session (the guest is left behind).
    const response = mode === 'sign-up' && user?.is_anonymous
      ? await supabase.auth.linkIdentity({ provider: 'google' })
      : await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        })
    if (response.error) {
      setError(accountErrorMessage(response.error))
      setBusy(false)
    }
  }

  return (
    <div className="auth-overlay" role="presentation">
      <section
        ref={dialogRef}
        aria-labelledby="auth-title"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        {onClose && (
          <button aria-label="إغلاق" className="auth-dialog__close" onClick={onClose} type="button">
            ×
          </button>
        )}
        {!onClose && initialView === 'welcome' && view === 'form' && (
          <button aria-label="رجوع" className="auth-dialog__close" onClick={() => setView('welcome')} type="button">
            ‹
          </button>
        )}
        {view === 'welcome' ? (
          <div className="auth-welcome">
            <h2 id="auth-title">أهلاً بك!</h2>
            <p>سجّل دخولك لحفظ نتائجك، أو ابدأ اللعب كضيف.</p>
            <button className="auth-primary" onClick={() => setView('form')} type="button">
              تسجيل الدخول أو إنشاء حساب
            </button>
            <button className="auth-secondary" disabled={busy || captchaPending} onClick={handleGuest} type="button">
              {busy ? 'لحظة من فضلك…' : captchaPending ? 'جارٍ التحقق…' : 'المتابعة كضيف'}
            </button>
            <CaptchaSlot captcha={captcha} />
          </div>
        ) : view === 'forgot' ? (
          <>
            <header className="auth-dialog__header">
              <h2 id="auth-title">نسيت كلمة السر؟</h2>
              <p>اكتب بريدك الإلكتروني وسنرسل لك رابطاً لتغيير كلمة السر.</p>
            </header>
            {resetSent ? (
              <p aria-live="polite" className="auth-success">
                إذا كان هناك حساب بهذا البريد، فقد أرسلنا لك رابطاً لتغيير كلمة السر. تحقق من بريدك (ومن مجلد الرسائل غير المرغوبة).
              </p>
            ) : (
              <form className="auth-form" onSubmit={handleForgot}>
                <label htmlFor="auth-reset-email">البريد الإلكتروني</label>
                <input
                  autoComplete="email"
                  id="auth-reset-email"
                  onChange={(event) => { setEmail(event.target.value); setError('') }}
                  placeholder="اكتب بريدك الإلكتروني"
                  required
                  type="email"
                  value={email}
                />
                <CaptchaSlot captcha={captcha} />
                {error && <p aria-live="polite" className={noticeClass(error)}>{error}</p>}
                <button className="auth-primary" disabled={busy || captchaPending} type="submit">
                  {busy ? 'لحظة من فضلك…' : captchaPending ? 'جارٍ التحقق…' : 'أرسل الرابط'}
                </button>
              </form>
            )}
            <button className="auth-link" onClick={backToLogin} type="button">
              رجوع لتسجيل الدخول
            </button>
          </>
        ) : (
          <>
            <header className="auth-dialog__header">
              <h2 id="auth-title">سجّل دخولك</h2>
              <p>احفظ نتائجك وادخل قائمة المتصدرين</p>
            </header>
            <div className="auth-tabs" role="tablist" aria-label="نوع الحساب">
              <button
                aria-selected={mode === 'sign-up'}
                className={mode === 'sign-up' ? 'is-active' : ''}
                onClick={() => { setMode('sign-up'); setError('') }}
                role="tab"
                type="button"
              >إنشاء حساب جديد</button>
              <button
                aria-selected={mode === 'sign-in'}
                className={mode === 'sign-in' ? 'is-active' : ''}
                onClick={() => { setMode('sign-in'); setError('') }}
                role="tab"
                type="button"
              >دخول</button>
            </div>
            <form className="auth-form" onSubmit={handleSubmit}>
              {mode === 'sign-up' && (
                <>
                  <label htmlFor="auth-display-name">اسم اللاعب</label>
                  <input
                    autoComplete="nickname"
                    id="auth-display-name"
                    maxLength={MAX_DISPLAY_NAME_LENGTH}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="اكتب اسمك (اختياري)"
                    type="text"
                    value={displayName}
                  />
                </>
              )}
              <label htmlFor="auth-email">البريد الإلكتروني</label>
              <input
                autoComplete="email"
                id="auth-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="اكتب بريدك الإلكتروني"
                required
                type="email"
                value={email}
              />
              <label htmlFor="auth-password">كلمة السر</label>
              <input
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                id="auth-password"
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(event) => { setPassword(event.target.value); setError('') }}
                placeholder={`كلمة السر (${MIN_PASSWORD_LENGTH} أحرف على الأقل)`}
                required
                type="password"
                value={password}
              />
              {mode === 'sign-up' && (
                <>
                  <label htmlFor="auth-confirm-password">تأكيد كلمة السر</label>
                  <input
                    autoComplete="new-password"
                    id="auth-confirm-password"
                    minLength={MIN_PASSWORD_LENGTH}
                    onChange={(event) => { setConfirmPassword(event.target.value); setError('') }}
                    placeholder="أعد كتابة كلمة السر"
                    required
                    type="password"
                    value={confirmPassword}
                  />
                </>
              )}
              {mode === 'sign-up' && (
                <label className="auth-accept" htmlFor="auth-accept-terms">
                  <input
                    checked={accepted}
                    id="auth-accept-terms"
                    onChange={(event) => { setAccepted(event.target.checked); setError('') }}
                    required
                    type="checkbox"
                  />
                  <span>
                    أوافق على <a href="/terms.html" rel="noopener" target="_blank">شروط الاستخدام</a> و<a href="/privacy.html" rel="noopener" target="_blank">سياسة الخصوصية</a>
                  </span>
                </label>
              )}
              {captchaKey && <CaptchaSlot captcha={captcha} />}
              {error && <p aria-live="polite" className={noticeClass(error)}>{error}</p>}
              <button className="auth-primary" disabled={busy || (captchaKey !== '' && captchaPending)} type="submit">
                {busy ? 'لحظة من فضلك…' : captchaKey !== '' && captchaPending ? 'جارٍ التحقق…' : mode === 'sign-in' ? 'دخول' : 'إنشاء حساب'}
              </button>
              {mode === 'sign-in' && (
                <button className="auth-link" onClick={openForgot} type="button">
                  نسيت كلمة السر؟
                </button>
              )}
            </form>
            <div className="auth-divider"><span>أو</span></div>
            <button className="auth-google" disabled={busy} onClick={handleGoogle} type="button">
              <span aria-hidden="true" className="auth-google__mark">G</span>
              المتابعة باستخدام Google
            </button>
            {mode === 'sign-in' && (
              <p className="auth-legal-note">
                بالمتابعة توافق على <a href="/terms.html" rel="noopener" target="_blank">شروط الاستخدام</a> و<a href="/privacy.html" rel="noopener" target="_blank">سياسة الخصوصية</a>
              </p>
            )}
          </>
        )}
        {error && view === 'welcome' && <p aria-live="polite" className={noticeClass(error)}>{error}</p>}
      </section>
    </div>
  )
}

export default AuthDialog
