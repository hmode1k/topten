import { useState, type FormEvent } from 'react'

type ChallengeGuessInputProps = {
  prompt: string
  disabled?: boolean
  onGuess: (guess: string) => void
}

function ChallengeGuessInput({
  prompt,
  disabled = false,
  onGuess,
}: ChallengeGuessInputProps) {
  const [guess, setGuess] = useState('')

  function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return

    onGuess(guess)
    setGuess('')
  }

  return (
    <section className="challenge-guess" aria-label="أدخل تخمينك">
      <p className="challenge-guess__prompt">{prompt}</p>
      <form className="challenge-guess__controls" onSubmit={submitGuess}>
        <input
          aria-label="اكتب اسم إجابتك"
          autoComplete="off"
          className="challenge-guess__field"
          disabled={disabled}
          onChange={(event) => setGuess(event.target.value)}
          placeholder="اكتب اسم موب..."
          type="text"
          value={guess}
        />
        <button
          aria-label="جرّب"
          className="pixel-button pixel-button--play challenge-guess__submit"
          disabled={disabled}
          type="submit"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M9 2h6v6h4v4h-4v10H9V12H5V8h4z" fill="currentColor" />
          </svg>
        </button>
      </form>
    </section>
  )
}

export default ChallengeGuessInput
