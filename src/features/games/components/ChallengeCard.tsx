import type { GameChallenge } from '../data'

const difficultyLevels = { easy: 1, medium: 2, hard: 3 }

type ChallengeCardProps = {
  challenge: GameChallenge
}

function ChallengeCard({ challenge }: ChallengeCardProps) {
  const unavailable = challenge.status !== 'available'

  return (
    <article className={`challenge-card${unavailable ? ' challenge-card--soon' : ' challenge-card--available'}`}>
      <span className="challenge-card__badge" aria-hidden="true">10</span>
      <div className="challenge-card__copy">
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
      </div>
      <div className="challenge-card__footer">
        <span className={`challenge-status${unavailable ? ' challenge-status--soon' : ''}`}>
          {challenge.statusLabel}
        </span>
        <span className="challenge-difficulty">
          {challenge.difficultyLabel}
          <span className="difficulty-meter" aria-label={`الصعوبة: ${challenge.difficultyLabel}`}>
            {[1, 2, 3].map((level) => (
              <span
                className={level <= difficultyLevels[challenge.difficulty] ? 'is-filled' : ''}
                key={level}
              />
            ))}
          </span>
        </span>
      </div>
    </article>
  )
}

export default ChallengeCard
