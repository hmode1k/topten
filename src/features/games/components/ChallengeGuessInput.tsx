type ChallengeGuessInputProps = {
  prompt: string
}

function ChallengeGuessInput({ prompt }: ChallengeGuessInputProps) {
  return (
    <section className="challenge-guess" aria-label="أدخل تخمينك">
      <p className="challenge-guess__prompt">{prompt}</p>
      <div className="challenge-guess__controls">
        <input
          aria-label="اكتب اسم إجابتك"
          autoComplete="off"
          className="challenge-guess__field"
          placeholder="اكتب اسم موب..."
          type="text"
        />
        <button
          aria-label="جرّب"
          className="pixel-button pixel-button--play challenge-guess__submit"
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M9 2h6v6h4v4h-4v10H9V12H5V8h4z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </section>
  )
}

export default ChallengeGuessInput
