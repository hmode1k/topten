import { useState, type FormEvent } from 'react'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { CONFIRM_WORD, formatDeletionDate, requestAccountDeletion } from './api'
import './account.css'

type DeleteAccountDialogProps = {
  /** False for accounts without a password: they type a word instead. */
  needsPassword: boolean
  onClose: () => void
  /** Called with the deletion time after the request was saved. */
  onRequested: (deleteAt: string) => void
}

/** Asks for the password, then starts the 7 day countdown to deleting the account. */
function DeleteAccountDialog({ needsPassword, onClose, onRequested }: DeleteAccountDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [deleteAt, setDeleteAt] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!value) {
      setError(needsPassword ? 'اكتب كلمة المرور.' : `اكتب كلمة «${CONFIRM_WORD}».`)
      return
    }
    setBusy(true)
    setError('')
    try {
      const time = await requestAccountDeletion(value)
      setDeleteAt(time)
      onRequested(time)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذّر تنفيذ الطلب. جرّب مرة أخرى.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="delete-account-title"
        aria-modal="true"
        className="auth-dialog delete-account-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <button aria-label="إغلاق" className="auth-dialog__close" onClick={onClose} type="button">×</button>
        <div className="auth-dialog__header">
          <h2 id="delete-account-title">حذف الحساب</h2>
        </div>

        {deleteAt ? (
          <div className="auth-welcome">
            <p className="delete-account__done">
              تم تسجيل الطلب. سيُحذف حسابك نهائياً في {formatDeletionDate(deleteAt)}. يمكنك الإلغاء قبل ذلك من الإعدادات.
            </p>
            <button className="auth-primary" onClick={onClose} type="button">حسناً</button>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <p className="delete-account__warning">
              سيُحذف حسابك مع كل ما فيه: التقدم والإحصائيات والقلوب والصورة والاقتراحات والتصويتات والبلاغات. لا يمكن استرجاعه بعد الحذف.
            </p>
            <p className="delete-account__note">
              تبقى لديك 7 أيام للتراجع. خلالها يعمل الحساب كالمعتاد ويمكنك إلغاء الحذف من الإعدادات.
            </p>

            <label htmlFor="delete-account-input">
              {needsPassword ? 'اكتب كلمة المرور للتأكيد' : `اكتب كلمة «${CONFIRM_WORD}» للتأكيد`}
            </label>
            <input
              autoComplete={needsPassword ? 'current-password' : 'off'}
              id="delete-account-input"
              maxLength={200}
              onChange={(event) => { setValue(event.target.value); setError('') }}
              type={needsPassword ? 'password' : 'text'}
              value={value}
            />

            {error && <p aria-live="polite" className="auth-error">{error}</p>}
            <button className="auth-primary delete-account__confirm" disabled={busy} type="submit">
              {busy ? 'لحظة من فضلك…' : 'حذف حسابي بعد 7 أيام'}
            </button>
            <button className="auth-secondary" onClick={onClose} type="button">تراجع</button>
          </form>
        )}
      </section>
    </div>
  )
}

export default DeleteAccountDialog
