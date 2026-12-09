import type { ReactNode } from 'react'

const attemptCount = 5

type ChallengeAttemptsProps = {
  strikes: number
  /** The hint button; it is only shown here on PC (a phone shows it elsewhere). */
  hint?: ReactNode
}

function ChallengeAttempts({ strikes, hint }: ChallengeAttemptsProps) {
  return (
    <section className="challenge-attempts" aria-labelledby="challenge-attempts-title">
      {hint && <div className="challenge-attempts__hint">{hint}</div>}
      <div className="challenge-attempts__group">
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
      </div>
    </section>
  )
}

export default ChallengeAttempts
