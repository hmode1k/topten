type ChallengeHintButtonProps = {
  busy: boolean
  disabled: boolean
  onClick: () => void
  className?: string
}

/** The "hint" button. It is shown in the attempts box on PC and next to the wrong guesses on a phone. */
function ChallengeHintButton({ busy, disabled, onClick, className = '' }: ChallengeHintButtonProps) {
  return (
    <button
      className={`challenge-hint ${className}`.trim()}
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
      <span>{busy ? 'لحظة…' : 'تلميح'}</span>
    </button>
  )
}

export default ChallengeHintButton
