import { useState, type FormEvent } from 'react'
import type { AuthError } from '@supabase/supabase-js'
import { useAuth } from '../../auth/AuthContext'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { supabase } from '../../lib/supabase'

const MIN_PASSWORD_LENGTH = 8

function passwordErrorMessage(error: AuthError): string {
  if (error.code === 'same_password' || /different from the old/i.test(error.message)) {
    return 'يجب أن تختلف كلمة السر الجديدة عن القديمة.'
  }
  if (/session/i.test(error.message)) {
    return 'انتهت صلاحية الرابط. اطلب رابطاً جديداً من شاشة تسجيل الدخول.'
  }
  return error.message
}

/** Shown when the player opens the reset link from the email: choose a new password. */
function PasswordRecoveryDialog() {
  const { finishPasswordRecovery } = useAuth()
  const dialogRef = useDialogFocus<HTMLElement>()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`يجب أن تتكون كلمة السر من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`)
      return
    }
    if (password !== confirmPassword) {
      setError('كلمتا السر غير متطابقتين.')
      return
    }
    setBusy(true)
    setError('')
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) setError(passwordErrorMessage(updateError))
    else setSaved(true)
    setBusy(false)
  }

  async function handleCancel() {
    setBusy(true)
    // Signing out sends the player back to the welcome screen; the sign-out event also ends the recovery step.
    await supabase.auth.signOut()
    finishPasswordRecovery()
  }

  return (
    <div className="auth-overlay" role="presentation">
      <section
        ref={dialogRef}
        aria-labelledby="recovery-title"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        {saved ? (
          <div className="auth-welcome">
            <h2 id="recovery-title">تم تغيير كلمة السر ✔</h2>
            <p>تم تسجيل دخولك بكلمة السر الجديدة.</p>
            <button className="auth-primary" onClick={finishPasswordRecovery} type="button">
              متابعة
            </button>
          </div>
        ) : (
          <>
            <header className="auth-dialog__header">
              <h2 id="recovery-title">كلمة سر جديدة</h2>
              <p>اختر كلمة سر جديدة لحسابك.</p>
            </header>
            <form className="auth-form" onSubmit={handleSubmit}>
              <label htmlFor="recovery-password">كلمة السر الجديدة</label>
              <input
                autoComplete="new-password"
                id="recovery-password"
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(event) => { setPassword(event.target.value); setError('') }}
                placeholder={`كلمة السر (${MIN_PASSWORD_LENGTH} أحرف على الأقل)`}
                required
                type="password"
                value={password}
              />
              <label htmlFor="recovery-confirm-password">تأكيد كلمة السر</label>
              <input
                autoComplete="new-password"
                id="recovery-confirm-password"
                minLength={MIN_PASSWORD_LENGTH}
                onChange={(event) => { setConfirmPassword(event.target.value); setError('') }}
                placeholder="أعد كتابة كلمة السر"
                required
                type="password"
                value={confirmPassword}
              />
              {error && <p aria-live="polite" className="auth-error">{error}</p>}
              <button className="auth-primary" disabled={busy} type="submit">
                {busy ? 'لحظة من فضلك…' : 'حفظ كلمة السر'}
              </button>
              <button className="auth-secondary" disabled={busy} onClick={handleCancel} type="button">
                إلغاء
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

export default PasswordRecoveryDialog
