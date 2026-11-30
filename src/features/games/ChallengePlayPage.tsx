import { useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import type { GameCategory, GameChallenge, ChallengeResult } from './data'
import { demoChallengeAnswers, type DemoAnswer } from './demoAnswers'
import ChallengeAnswerSlots from './components/ChallengeAnswerSlots'
import ChallengeAttempts from './components/ChallengeAttempts'
import ChallengeGuessInput, { type ChallengeGuessFeedback } from './components/ChallengeGuessInput'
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

  function submitGuess(guess: string): ChallengeGuessFeedback {
    if (!answers) return { kind: 'info', message: 'قائمة الإجابات التجريبية غير متوفرة لهذا التحدي بعد.' }
    if (!guess.trim()) return { kind: 'info', message: 'اكتب تخمينك أولاً.' }

    const exactFound = answers.find(
      (answer) => foundAnswerIds.includes(answer.id)
        && [answer.label, ...answer.aliases].some((name) => normalizeGuess(name) === normalizeGuess(guess)),
    )
    if (exactFound) return { kind: 'info', message: 'لقد وجدنا هذه الإجابة بالفعل.' }

    const answer = answerForGuess(guess, answers, foundAnswerIds)
    if (answer) {
      const nextFoundIds = [...foundAnswerIds, answer.id]
      setFoundAnswerIds(nextFoundIds)

      if (nextFoundIds.length === answers.length) {
        setOutcome('won')
        onResult(challenge.id, 'won')
        return { kind: 'success', message: 'إجابة صحيحة! أكملت التحدي.' }
      }

      return { kind: 'success', message: `إجابة صحيحة: ${answer.label}` }
    }

    const nextStrikes = strikes + 1
    setStrikes(nextStrikes)
    if (nextStrikes >= maxStrikes) {
      setOutcome('lost')
      onResult(challenge.id, 'lost')
      return { kind: 'error', message: 'إجابة خاطئة. انتهت المحاولات.' }
    }

    return { kind: 'error', message: `إجابة خاطئة. ${nextStrikes} من ${maxStrikes} أخطاء.` }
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
          initialFeedback={!answers
            ? { kind: 'info', message: 'الإجابات التجريبية متوفرة حالياً لتحدي توب 10 موب فقط.' }
            : undefined}
          onGuess={submitGuess}
        />
      </div>
      <BottomNavigation activePage="games" onNavigate={onNavigate} />
      {outcome && (
        <div className="challenge-result-overlay">
          <section
            aria-labelledby="challenge-result-title"
            aria-modal="true"
            className={`challenge-result-card is-${outcome}`}
            role="dialog"
          >
            <span className="challenge-result-card__eyebrow">
              {outcome === 'won' ? 'أحسنت!' : 'انتهت اللعبة'}
            </span>
            <h2 id="challenge-result-title">
              {outcome === 'won' ? 'فزت بالتحدي!' : 'خسرت التحدي'}
            </h2>
            <p>
              {outcome === 'won'
                ? 'وجدت جميع الإجابات العشر.'
                : `وجدت ${foundAnswerIds.length} من ${answers?.length ?? 10} إجابات.`}
            </p>
            <div className="challenge-result-card__actions">
              <button className="pixel-button pixel-button--play" onClick={retryChallenge} type="button">
                العب مرة أخرى
              </button>
              <button className="challenge-play-back" onClick={onBack} type="button">
                العودة للتحديات
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default ChallengePlayPage
