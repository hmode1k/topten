import type { GameChallenge } from '../data'
import ChallengeNumberBadge from './ChallengeNumberBadge'

const difficultyLevels = { easy: 1, medium: 2, hard: 3 }

type ChallengeCardProps = {
  challenge: GameChallenge
}

function ChallengeCard({ challenge }: ChallengeCardProps) {
  const unavailable = challenge.status !== 'available'

  const resultClass = challenge.result ? ` challenge-card--${challenge.result}` : ''

  return (
    <article className={`challenge-card${unavailable ? ' challenge-card--soon' : ''}${resultClass}`}>
      <ChallengeNumberBadge available={!unavailable} result={challenge.result} />
      <div className="challenge-card__copy">
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
      </div>
      <div className="challenge-card__footer">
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
