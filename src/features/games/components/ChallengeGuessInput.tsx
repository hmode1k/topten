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
        <button className="pixel-button pixel-button--play challenge-guess__submit" type="button">
          جرّب
        </button>
      </div>
    </section>
  )
}

export default ChallengeGuessInput
