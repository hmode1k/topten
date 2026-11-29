import ChallengeCard from './ChallengeCard'
import type { GameChallenge } from '../data'

type ChallengeListProps = {
  challenges: GameChallenge[]
  onSelectChallenge: (challenge: GameChallenge) => void
}

function ChallengeList({ challenges, onSelectChallenge }: ChallengeListProps) {
  if (challenges.length === 0) {
    return <p className="challenge-empty">لا توجد تحديات لهذه الفئة حالياً.</p>
  }

  return (
    <div className="challenge-scroll" aria-label="تحديات الفئة">
      <div className="challenge-grid">
        {challenges.map((challenge) => (
          <ChallengeCard challenge={challenge} key={challenge.id} onSelect={onSelectChallenge} />
        ))}
      </div>
    </div>
  )
}

export default ChallengeList
