import { useDialogFocus } from '../../lib/useDialogFocus'
import AboutContent from './AboutContent'
import LegalLinks from './LegalLinks'

type AboutDialogProps = {
  onClose: () => void
}

/** The "what is this game" popup, opened from the settings window. */
function AboutDialog({ onClose }: AboutDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-label="عن اللعبة"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <AboutContent />
        <button className="auth-primary about__start" onClick={onClose} type="button">
          إغلاق
        </button>
        <LegalLinks />
      </section>
    </div>
  )
}

export default AboutDialog
