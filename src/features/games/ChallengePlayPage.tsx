import { useEffect, useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import type { GameCategory, GameChallenge, ChallengeResult } from './data'
import ChallengeAnswerSlots from './components/ChallengeAnswerSlots'
import ChallengeAttempts from './components/ChallengeAttempts'
import ChallengeGuessInput, { type GuessResult } from './components/ChallengeGuessInput'
import GamesHeader from './components/GamesHeader'
import { checkChallengeGuess, startChallengeRun } from './catalog'
import { abandonChallengeRun } from '../hearts/api'

const answerSlotCount = 10

type ChallengePlayPageProps = {
  challenge: GameChallenge
  category: GameCategory
  runId: string
  onBack: () => void
  onNavigate: (page: AppPage) => void
  onResult: (challengeId: string, result: ChallengeResult) => void
}

function ChallengePlayPage({ challenge, category, runId: initialRunId, onBack, onNavigate, onResult }: ChallengePlayPageProps) {
  const [runId, setRunId] = useState(initialRunId)
  const [answers, setAnswers] = useState<Array<string | null>>(() => Array(answerSlotCount).fill(null))
  const [strikes, setStrikes] = useState(0)
  const [outcome, setOutcome] = useState<ChallengeResult | null>(null)
  const [restarting, setRestarting] = useState(false)
  const [restartError, setRestartError] = useState('')

  useEffect(() => {
    function abandonOnPageExit() {
      void abandonChallengeRun(runId).catch(() => {
        // The next authenticated request will close any unfinished run if page exit interrupts this call.
      })
    }

    window.addEventListener('pagehide', abandonOnPageExit)
    return () => window.removeEventListener('pagehide', abandonOnPageExit)
  }, [runId])

  async function submitGuess(guess: string): Promise<GuessResult> {
    if (!guess.trim() || outcome !== null) return null

    const feedback = await checkChallengeGuess(runId, guess)
    setStrikes(feedback.strikes)
    if (feedback.correct && feedback.slot && feedback.answer) {
      const answerIndex = feedback.slot - 1
      if (answers[answerIndex] !== null || answerIndex < 0 || answerIndex >= answerSlotCount) return null

      const nextAnswers = [...answers]
      nextAnswers[answerIndex] = feedback.answer
      setAnswers(nextAnswers)

      if (feedback.won) {
        setOutcome('won')
        onResult(challenge.id, 'won')
      }

      return 'correct'
    }

    if (feedback.lost) {
      setOutcome('lost')
      onResult(challenge.id, 'lost')
    }

    return 'wrong'
  }

  async function retryChallenge() {
    setRestarting(true)
    setRestartError('')
    try {
      const nextRunId = await startChallengeRun(challenge.id, crypto.randomUUID())
      setRunId(nextRunId)
      setAnswers(Array(answerSlotCount).fill(null))
      setStrikes(0)
      setOutcome(null)
    } catch (error) {
      setRestartError(error instanceof Error ? error.message : 'تعذّر بدء محاولة جديدة.')
    } finally {
      setRestarting(false)
    }
  }

  return (
    <main className="games-page challenge-play-page" lang="ar" dir="rtl">
      <div className="games-page__content challenge-play-page__content">
        <div className="challenge-play-header">
          <GamesHeader
            title={challenge.title}
            subtitle={`لقيت ${answers.filter((answer) => answer !== null).length} من ${answerSlotCount}`}
            mascotSrc="/assets/games-mascot.png"
          />
          <button className="challenge-play-back" onClick={onBack} type="button">
            <span>{category.name}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <ChallengeAttempts strikes={strikes} />
        <ChallengeAnswerSlots answers={answers} />
        <ChallengeGuessInput
          prompt={challenge.description}
          disabled={outcome !== null || restarting}
          onGuess={submitGuess}
        />
        {restartError && <p className="challenge-guess__error" role="alert">{restartError}</p>}
      </div>
      <BottomNavigation activePage="games" onNavigate={onNavigate} />
      {outcome && (
        <div className="challenge-result-overlay">
          <audio
            autoPlay
            loop={false}
            src={outcome === 'won' ? '/audio-win.mp3' : '/audio-lose.mp3'}
          />
          <section
            aria-label={outcome === 'won' ? 'فزت بالتحدي' : 'خسرت التحدي'}
            aria-modal="true"
            className={`challenge-result-card is-${outcome}`}
            role="dialog"
          >
            <video
              aria-hidden="true"
              autoPlay
              className="challenge-result-card__video"
              playsInline
              src={outcome === 'won' ? '/videos/win-card.webm' : '/videos/lose-full.webm'}
            />
            <button
              aria-label="العب مرة ثانية"
              className="challenge-result-card__action challenge-result-card__action--retry"
              disabled={restarting}
              onClick={retryChallenge}
              type="button"
            />
            <button
              aria-label="كل التحديات"
              className="challenge-result-card__action challenge-result-card__action--back"
              onClick={onBack}
              type="button"
            />
          </section>
        </div>
      )}
    </main>
  )
}

export default ChallengePlayPage
