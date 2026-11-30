import { useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import type { GameCategory, GameChallenge, ChallengeResult } from './data'
import { demoChallengeAnswers, type DemoAnswer } from './demoAnswers'
import ChallengeAnswerSlots from './components/ChallengeAnswerSlots'
import ChallengeAttempts from './components/ChallengeAttempts'
import ChallengeGuessInput, { type GuessResult } from './components/ChallengeGuessInput'
import GamesHeader from './components/GamesHeader'

const maxStrikes = 5

type ChallengePlayPageProps = {
  challenge: GameChallenge
  category: GameCategory
  onBack: () => void
  onNavigate: (page: AppPage) => void
  onResult: (challengeId: string, result: ChallengeResult) => void
}

function normalizeGuess(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '')
    .toLocaleLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

function isOneEditAway(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1 || left === right) return false

  let leftIndex = 0
  let rightIndex = 0
  let edits = 0

  while (leftIndex < left.length && rightIndex < right.length) {
    if (left[leftIndex] === right[rightIndex]) {
      leftIndex += 1
      rightIndex += 1
      continue
    }

    edits += 1
    if (edits > 1) return false

    if (left.length > right.length) leftIndex += 1
    else if (right.length > left.length) rightIndex += 1
    else {
      leftIndex += 1
      rightIndex += 1
    }
  }

  return edits + Number(leftIndex < left.length || rightIndex < right.length) === 1
}

function answerForGuess(guess: string, answers: DemoAnswer[], foundAnswerIds: string[]) {
  const normalizedGuess = normalizeGuess(guess)
  const availableAnswers = answers.filter((answer) => !foundAnswerIds.includes(answer.id))
  const normalizedNames = (answer: DemoAnswer) => [answer.label, ...answer.aliases].map(normalizeGuess)
  const exactMatches = availableAnswers.filter((answer) => normalizedNames(answer).includes(normalizedGuess))

  if (exactMatches.length === 1) return exactMatches[0]

  if (normalizedGuess.length < 6) return undefined

  const closeMatches = availableAnswers.filter((answer) =>
    normalizedNames(answer).some((name) => name.length >= 6 && isOneEditAway(normalizedGuess, name)),
  )

  return closeMatches.length === 1 ? closeMatches[0] : undefined
}

function ChallengePlayPage({ challenge, category, onBack, onNavigate, onResult }: ChallengePlayPageProps) {
  const answers = demoChallengeAnswers[challenge.id]
  const [foundAnswerIds, setFoundAnswerIds] = useState<string[]>([])
  const [strikes, setStrikes] = useState(0)
  const [outcome, setOutcome] = useState<ChallengeResult | null>(null)

  function submitGuess(guess: string): GuessResult {
    if (!answers || !guess.trim()) return null

    const exactFound = answers.find(
      (answer) => foundAnswerIds.includes(answer.id)
        && [answer.label, ...answer.aliases].some((name) => normalizeGuess(name) === normalizeGuess(guess)),
    )
    if (exactFound) return null

    const answer = answerForGuess(guess, answers, foundAnswerIds)
    if (answer) {
      const nextFoundIds = [...foundAnswerIds, answer.id]
      setFoundAnswerIds(nextFoundIds)

      if (nextFoundIds.length === answers.length) {
        setOutcome('won')
        onResult(challenge.id, 'won')
      }

      return 'correct'
    }

    const nextStrikes = strikes + 1
    setStrikes(nextStrikes)
    if (nextStrikes >= maxStrikes) {
      setOutcome('lost')
      onResult(challenge.id, 'lost')
    }

    return 'wrong'
  }

  function retryChallenge() {
    setFoundAnswerIds([])
    setStrikes(0)
    setOutcome(null)
  }

  return (
    <main className="games-page challenge-play-page" lang="ar" dir="rtl">
      <div className="games-page__content challenge-play-page__content">
        <div className="challenge-play-header">
          <GamesHeader
            title={challenge.title}
            subtitle={`لقيت ${foundAnswerIds.length} من ${answers?.length ?? 10}`}
            mascotSrc="/assets/games-mascot.png"
          />
          <button className="challenge-play-back" onClick={onBack} type="button">
            <span>{category.name}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <ChallengeAttempts strikes={strikes} />
        <ChallengeAnswerSlots answers={answers ?? []} foundAnswerIds={foundAnswerIds} />
        <ChallengeGuessInput
          prompt={challenge.description}
          disabled={!answers || outcome !== null}
          onGuess={submitGuess}
        />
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
