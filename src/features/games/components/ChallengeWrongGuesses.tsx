type ChallengeWrongGuessesProps = {
  guesses: string[]
}

/** The wrong guesses made in this run, shown in red under the guess box. */
function ChallengeWrongGuesses({ guesses }: ChallengeWrongGuessesProps) {
  if (guesses.length === 0) return null
  return (
    <section aria-label="إجاباتك الخاطئة" className="challenge-wrong">
      <ul className="challenge-wrong__list">
        {guesses.map((guess, index) => (
          <li className="challenge-wrong__item" key={`${index}-${guess}`}>{guess}</li>
        ))}
      </ul>
    </section>
  )
}

export default ChallengeWrongGuesses
