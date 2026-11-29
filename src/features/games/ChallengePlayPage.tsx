import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import type { GameCategory, GameChallenge } from './data'
import ChallengeAnswerSlots from './components/ChallengeAnswerSlots'
import ChallengeAttempts from './components/ChallengeAttempts'
import ChallengeGuessInput from './components/ChallengeGuessInput'
import GamesHeader from './components/GamesHeader'

type ChallengePlayPageProps = {
  challenge: GameChallenge
  category: GameCategory
  onBack: () => void
  onNavigate: (page: AppPage) => void
}

function ChallengePlayPage({ challenge, category, onBack, onNavigate }: ChallengePlayPageProps) {
  return (
    <main className="games-page challenge-play-page" lang="ar" dir="rtl">
      <div className="games-page__content challenge-play-page__content">
        <div className="challenge-play-header">
          <GamesHeader
            title={challenge.title}
            subtitle="لقيت 0 من 10"
            mascotSrc="/assets/games-mascot.png"
          />
          <button className="challenge-play-back" onClick={onBack} type="button">
            <span>{category.name}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <ChallengeAttempts />
        <ChallengeAnswerSlots />
        <ChallengeGuessInput prompt={challenge.description} />
      </div>
      <BottomNavigation activePage="games" onNavigate={onNavigate} />
    </main>
  )
}

export default ChallengePlayPage
