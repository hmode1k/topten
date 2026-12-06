import { useDialogFocus } from '../../lib/useDialogFocus'

type GuestNeedsAccountDialogProps = {
  onSignIn: () => void
  onClose: () => void
}

/** Shown to guests who tap "suggest": suggesting needs an account (voting does not). */
function GuestNeedsAccountDialog({ onSignIn, onClose }: GuestNeedsAccountDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-describedby="guest-suggest-body"
        aria-labelledby="guest-suggest-title"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <div className="auth-welcome">
          <h2 id="guest-suggest-title">لازم يكون عندك حساب</h2>
          <p id="guest-suggest-body">لتقدر تقترح تحديات أو فئات لازم تسجّل حساب. التصويت متاح للجميع.</p>
          <button className="auth-primary" onClick={onSignIn} type="button">
            تسجيل الدخول / حساب جديد
          </button>
          <button className="auth-secondary" onClick={onClose} type="button">
            لاحقاً
          </button>
        </div>
      </section>
    </div>
  )
}

export default GuestNeedsAccountDialog
