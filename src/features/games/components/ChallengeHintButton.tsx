type ChallengeHintButtonProps = {
  busy: boolean
  disabled: boolean
  hintsUsed: number
  hintsAllowed: number
  maxHints: number
  onClick: () => void
  className?: string
}

/** The "hint" button. It is shown in the attempts box on PC and next to the wrong guesses on a phone. */
function ChallengeHintButton({ busy, disabled, hintsUsed, hintsAllowed, maxHints, onClick, className = '' }: ChallengeHintButtonProps) {
  const ready = hintsAllowed - hintsUsed > 0
  const exhausted = !ready && hintsUsed >= maxHints
  const needsAd = !ready && !exhausted
  const label = exhausted ? 'انتهت التلميحات' : 'تلميح'
  return (
    <button
      aria-label={needsAd ? 'تلميح إضافي: شاهد إعلاناً' : label}
      className={`challenge-hint ${needsAd ? 'is-ad' : ''} ${className}`.trim()}
      disabled={disabled || busy}
      onClick={onClick}
      type="button"
    >
      <svg aria-hidden="true" height="16" shapeRendering="crispEdges" viewBox="0 0 8 8" width="16">
        <rect fill="#ffe27a" height="1" width="4" x="2" y="0" />
        <rect fill="#ffe27a" height="3" width="6" x="1" y="1" />
        <rect fill="#ffe27a" height="1" width="4" x="2" y="4" />
        <rect fill="#cbbbf0" height="1" width="2" x="3" y="5" />
        <rect fill="#cbbbf0" height="1" width="2" x="3" y="6" />
      </svg>
      <span>{busy ? 'لحظة…' : label}</span>
      {!busy && ready && <span className="challenge-hint__badge">1/1</span>}
      {!busy && needsAd && (
        <span className="challenge-hint__badge challenge-hint__badge--ad">
          <svg aria-hidden="true" height="10" shapeRendering="crispEdges" viewBox="0 0 5 7" width="8">
            <path d="M0 0h1v1h1v1h1v1h1v1H3v1H2v1H1v1H0z" fill="currentColor" />
          </svg>
          إعلان
        </span>
      )}
    </button>
  )
}

export default ChallengeHintButton
