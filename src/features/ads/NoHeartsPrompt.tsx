import './ads.css'

type NoHeartsPromptProps = {
  onClose: () => void
  onWatchAd: () => void
}

import { useDialogFocus } from '../../lib/useDialogFocus'

function NoHeartsPrompt({ onClose, onWatchAd }: NoHeartsPromptProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  return (
    <div className="no-hearts-overlay" role="presentation">
      <section
        ref={dialogRef}
        aria-describedby="no-hearts-body"
        aria-labelledby="no-hearts-title"
        aria-modal="true"
        className="no-hearts-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <h2 id="no-hearts-title">خلصت قلوبك!</h2>
        <p id="no-hearts-body">بدك تشاهد إعلان لتكسب قلب وتكمل هالتحدي؟</p>
        <button className="pixel-button pixel-button--play no-hearts-dialog__watch" onClick={onWatchAd} type="button">
          شاهد إعلان واكسب قلب
        </button>
        <button className="no-hearts-dialog__cancel" onClick={onClose} type="button">
          ليس الآن
        </button>
      </section>
    </div>
  )
}

export default NoHeartsPrompt
