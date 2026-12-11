import { formatDailyDate, type GameChallenge } from '../data'
import ChallengeNumberBadge from './ChallengeNumberBadge'

const difficultyLevels = { easy: 1, medium: 2, hard: 3 }

type ChallengeCardProps = {
  challenge: GameChallenge
  onSelect: (challenge: GameChallenge) => void
  disabled?: boolean
}

function ChallengeCard({ challenge, onSelect, disabled = false }: ChallengeCardProps) {
  const resultClass = (challenge.result ? ` challenge-card--${challenge.result}` : '') + (challenge.dailyDate ? ' challenge-card--daily' : '')

  return (
    <button
      className={`challenge-card${resultClass}`}
      disabled={disabled}
      type="button"
      onClick={() => onSelect(challenge)}
    >
      <ChallengeNumberBadge result={challenge.result} />
      {challenge.isNew && <span className="challenge-card__new">جديد</span>}
      <div className="challenge-card__copy">
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
      </div>
      <div className="challenge-card__footer">
        {challenge.dailyDate && (
          <span className="challenge-card__date">{formatDailyDate(challenge.dailyDate)}</span>
        )}
        <span className="challenge-difficulty">
          {challenge.difficultyLabel}
          <span className={`difficulty-meter difficulty-meter--${challenge.difficulty}`} aria-label={`الصعوبة: ${challenge.difficultyLabel}`}>
            {[1, 2, 3].map((level) => (
              <span
                className={level <= difficultyLevels[challenge.difficulty] ? 'is-filled' : ''}
                key={level}
              />
            ))}
          </span>
        </span>
      </div>
    </button>
  )
}

export default ChallengeCard
