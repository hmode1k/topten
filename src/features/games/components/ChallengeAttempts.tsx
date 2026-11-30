const attemptCount = 5

type ChallengeAttemptsProps = {
  strikes: number
}

function ChallengeAttempts({ strikes }: ChallengeAttemptsProps) {
  return (
    <section className="challenge-attempts" aria-labelledby="challenge-attempts-title">
      <h2 id="challenge-attempts-title">المحاولات</h2>
      <div
        className="challenge-attempts__markers"
        aria-label={`${strikes} من ${attemptCount} أخطاء`}
      >
        {Array.from({ length: attemptCount }, (_, index) => (
          <span
            aria-hidden="true"
            className={index < strikes ? 'is-used' : undefined}
            key={index}
          />
        ))}
      </div>
    </section>
  )
}

export default ChallengeAttempts
