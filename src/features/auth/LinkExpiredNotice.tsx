import { useDialogFocus } from '../../lib/useDialogFocus'

/** Shown when the player opens an email link that has expired or was already used. */
function LinkExpiredNotice({ onClose }: { onClose: () => void }) {
  const dialogRef = useDialogFocus<HTMLElement>()
  function handleClose() {
    // Remove the error from the address so a reload does not show this again.
    window.history.replaceState(null, '', window.location.pathname)
    onClose()
  }

  return (
    <div className="auth-overlay" role="presentation">
      <section
        ref={dialogRef}
        aria-labelledby="link-expired-title"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="alertdialog"
      >
        <div className="auth-welcome">
          <h2 id="link-expired-title">الرابط ما عاد يشتغل</h2>
          <p>الرابط انتهت صلاحيته أو انستخدم من قبل. اطلب رابط جديد من شاشة تسجيل الدخول عن طريق «نسيت كلمة السر؟».</p>
          <button className="auth-primary" onClick={handleClose} type="button">
            حسناً
          </button>
        </div>
      </section>
    </div>
  )
}

export default LinkExpiredNotice
