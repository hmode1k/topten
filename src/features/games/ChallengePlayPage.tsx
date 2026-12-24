import { useEffect, useRef, useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import type { GameCategory, GameChallenge, ChallengeResult } from './data'
import ChallengeAnswerSlots from './components/ChallengeAnswerSlots'
import ChallengeAttempts from './components/ChallengeAttempts'
import ChallengeHintButton from './components/ChallengeHintButton'
import ChallengeWrongGuesses from './components/ChallengeWrongGuesses'
import ChallengeGuessInput, { type GuessResult } from './components/ChallengeGuessInput'
import GamesHeader from './components/GamesHeader'
import { useVolume } from '../settings/soundSettings'
import { checkChallengeGuess, claimHintAd, revealChallengeHint, startChallengeRun } from './catalog'
import RewardedAdModal from '../ads/RewardedAdModal'
import NoHeartsPrompt from '../ads/NoHeartsPrompt'
import { claimAdReward } from '../hearts/api'
import { useHearts } from '../hearts/HeartsContext'
import { friendlyError } from '../../lib/errors'
import { hasModalGuard, isProgrammaticPop, markProgrammaticBack } from '../../lib/navigationGuard'
import LoseHeartBreak from './components/LoseHeartBreak'

const answerSlotCount = 10
const MAX_HINTS = 3

type ChallengePlayPageProps = {
  challenge: GameChallenge
  category: GameCategory
  runId: string
  onBack: () => void
  onNavigate: (page: AppPage) => void
  onResult: (challengeId: string, result: ChallengeResult) => void
  /** Called when a retry starts a new run, so the page above always knows which run is open. */
  onRunChange?: (runId: string) => void
}

function ChallengePlayPage({ challenge, category, runId: initialRunId, onBack, onNavigate, onResult, onRunChange }: ChallengePlayPageProps) {
  const [runId, setRunId] = useState(initialRunId)
  const [answers, setAnswers] = useState<Array<string | null>>(() => Array(answerSlotCount).fill(null))
  const [strikes, setStrikes] = useState(0)
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([])
  const [hintBusy, setHintBusy] = useState(false)
  const [hintError, setHintError] = useState('')
  const [hintsUsed, setHintsUsed] = useState(0)
  const [hintsAllowed, setHintsAllowed] = useState(1) // 1 free hint; each ad adds one, up to 3
  const [watchingHintAd, setWatchingHintAd] = useState(false)
  const [outcome, setOutcome] = useState<ChallengeResult | null>(null)
  const [restarting, setRestarting] = useState(false)
  const [restartError, setRestartError] = useState('')
  const [heartPromptOpen, setHeartPromptOpen] = useState(false)
  const [heartsLeft, setHeartsLeft] = useState<0 | 1 | 2 | null>(null)
  const [watchingHeartAd, setWatchingHeartAd] = useState(false)
  const volume = useVolume()
  const soundOn = volume > 0
  const { adjustHearts, applyHearts, refreshHearts, setRunActive } = useHearts()
  const [pendingLeave, setPendingLeave] = useState<{ run: () => void } | null>(null)
  const outcomeRef = useRef<ChallengeResult | null>(null)
  const onBackRef = useRef(onBack)
  // The latest board, readable inside async code. A guess and a hint can finish in any order, so neither may
  // build the new board from the one it saw when it started.
  const answersRef = useRef(answers)

  // While the run is open, the hearts are not re-read automatically: reading them on the server closes open runs.
  useEffect(() => {
    setRunActive(outcome === null)
    return () => setRunActive(false)
  }, [outcome, setRunActive])

  useEffect(() => {
    outcomeRef.current = outcome
    onBackRef.current = onBack
  }, [outcome, onBack])

  useEffect(() => {
    answersRef.current = answers
  }, [answers])

  // After a loss, read the hearts the player has left so the lost one can be shown breaking.
  useEffect(() => {
    if (outcome !== 'lost') {
      setHeartsLeft(null)
      return
    }
    let current = true
    // Ask the server (and update the saved hearts) so the lose screen shows the real number left.
    void refreshHearts().then((snapshot) => {
      if (current && snapshot && snapshot.hearts !== 3) setHeartsLeft(snapshot.hearts)
    })
    return () => { current = false }
  }, [outcome, refreshHearts])

  // While the run is still open, leaving costs a heart, so the browser asks before closing or reloading the tab.
  // (Browsers show their own fixed wording here; it cannot be customised.)
  useEffect(() => {
    if (outcome !== null) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [outcome])

  // The browser's back button: add one history step to stand on, and when the player goes back
  // put it straight back and ask first, instead of leaving the challenge.
  useEffect(() => {
    let pushed = false
    // Pushed on a timer so React StrictMode's quick mount/unmount in development only pushes once.
    const timer = window.setTimeout(() => {
      window.history.pushState({ challengeGuard: true }, '')
      pushed = true
    }, 0)

    function handlePopState(event: PopStateEvent) {
      if (isProgrammaticPop(event)) return
      if (hasModalGuard()) return // a modal on top (the rewarded ad) answers the back button
      if (!pushed) return
      pushed = false
      if (outcomeRef.current === null) {
        window.history.pushState({ challengeGuard: true }, '')
        pushed = true
        setPendingLeave({ run: () => onBackRef.current() })
      } else {
        onBackRef.current()
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('popstate', handlePopState)
      if (pushed && (window.history.state as { challengeGuard?: boolean } | null)?.challengeGuard) {
        markProgrammaticBack()
        window.history.back()
      }
    }
  }, [])

  // Leaving an unfinished run asks first; a finished run (won or lost) leaves straight away.
  function requestLeave(run: () => void) {
    if (outcome === null) setPendingLeave({ run })
    else run()
  }

  async function submitGuess(guess: string): Promise<GuessResult> {
    if (!guess.trim() || outcome !== null) return null

    // An answer already on the board, typed exactly as shown, needs no trip to the server.
    const typed = guess.trim().toLowerCase()
    if (answersRef.current.some((answer) => answer !== null && answer.toLowerCase() === typed)) return 'duplicate'

    const feedback = await checkChallengeGuess(runId, guess)
    setStrikes(feedback.strikes)
    // The server says the same for another spelling of an answer that was already found.
    if (feedback.duplicate) return 'duplicate'
    if (feedback.correct && feedback.slot && feedback.answer) {
      const answerIndex = feedback.slot - 1
      if (answerIndex < 0 || answerIndex >= answerSlotCount) return null
      // A hint may have revealed this very answer while the guess was on its way.
      if (answersRef.current[answerIndex] !== null) return 'duplicate'

      const found = feedback.answer
      setAnswers((current) => current.map((answer, index) => (index === answerIndex ? found : answer)))

      if (feedback.won) {
        setOutcome('won')
        void refreshHearts() // a win gives the heart back
        onResult(challenge.id, 'won')
      }

      return 'correct'
    }

    // Remember the wrong guess (once) so it can be shown in red under the box.
    const wrongText = guess.trim()
    setWrongGuesses((current) => (
      current.some((item) => item.toLowerCase() === wrongText.toLowerCase()) ? current : [...current, wrongText]
    ))

    if (feedback.lost) {
      setOutcome('lost')
      onResult(challenge.id, 'lost')
    }

    return 'wrong'
  }

  // Reveals one random answer and applies it. Throws when the server refuses.
  async function revealHint() {
    const feedback = await revealChallengeHint(runId)
    const answerIndex = (feedback.slot ?? 0) - 1
    if (answerIndex >= 0 && answerIndex < answerSlotCount && feedback.answer) {
      const revealed = feedback.answer
      setAnswers((current) => current.map((answer, index) => (index === answerIndex ? revealed : answer)))
    }
    if (typeof feedback.hints_used === 'number') setHintsUsed(feedback.hints_used)
    if (typeof feedback.hints_allowed === 'number') setHintsAllowed(feedback.hints_allowed)
    if (feedback.won) {
      setOutcome('won')
      void refreshHearts() // a win gives the heart back
      onResult(challenge.id, 'won')
    }
  }

  // A hint that is ready is revealed at once; otherwise the player is offered an ad (at most 3 hints per run).
  async function handleHint() {
    if (hintBusy || outcome !== null || restarting) return
    setHintError('')
    if (hintsUsed >= hintsAllowed) {
      if (hintsUsed < MAX_HINTS) setWatchingHintAd(true)
      return
    }
    setHintBusy(true)
    try {
      await revealHint()
    } catch (error) {
      setHintError(friendlyError(error, 'تعذّر كشف التلميح. جرّب مرة أخرى.'))
    } finally {
      setHintBusy(false)
    }
  }

  async function rewardHint(sessionId: string) {
    const credit = await claimHintAd(sessionId, runId)
    setHintsAllowed(credit.hints_allowed)
    setWatchingHintAd(false)
    try {
      await revealHint()
    } catch (error) {
      // The extra hint is kept; the player can press the button again.
      setHintError(friendlyError(error, 'تعذّر كشف التلميح. اضغط زر التلميح مرة أخرى.'))
    }
  }

  async function retryChallenge() {
    // Today's daily challenge can be played once; the server refuses a second try, so say so without asking it.
    if (challenge.playOnce) {
      setRestartError('تحدي اليوم يُلعب مرة واحدة فقط. التحدي الجديد غداً.')
      return
    }
    setRestarting(true)
    setRestartError('')
    try {
      const nextRunId = await startChallengeRun(challenge.id, crypto.randomUUID())
      if (!nextRunId) {
        applyHearts(0)
        setHeartPromptOpen(true)
        return
      }
      adjustHearts(-1) // no server read here, it would close the run just started
      setRunId(nextRunId)
      onRunChange?.(nextRunId)
      setAnswers(Array(answerSlotCount).fill(null))
      setStrikes(0)
      setWrongGuesses([])
      setHintsUsed(0)
      setHintsAllowed(1)
      setOutcome(null)
    } catch (error) {
      setRestartError(friendlyError(error, 'تعذّر بدء محاولة جديدة.'))
    } finally {
      setRestarting(false)
    }
  }

  async function rewardHeartAndRetry(sessionId: string) {
    applyHearts(await claimAdReward(sessionId))
    const nextRunId = await startChallengeRun(challenge.id, crypto.randomUUID())
    if (!nextRunId) throw new Error('تعذّر بدء التحدي بعد إضافة القلب.')
    adjustHearts(-1) // no server read here, it would close the run just started
    setRunId(nextRunId)
    onRunChange?.(nextRunId)
    setAnswers(Array(answerSlotCount).fill(null))
    setStrikes(0)
    setWrongGuesses([])
    setHintsUsed(0)
    setHintsAllowed(1)
    setOutcome(null)
    setHeartPromptOpen(false)
    setWatchingHeartAd(false)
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
          <button className="challenge-play-back" onClick={() => requestLeave(onBack)} type="button">
            <span>{category.name}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <ChallengeAttempts
          hint={<ChallengeHintButton
            busy={hintBusy}
            disabled={outcome !== null || restarting || hintsUsed >= MAX_HINTS}
            hintsUsed={hintsUsed}
            hintsAllowed={hintsAllowed}
            maxHints={MAX_HINTS}
            onClick={() => void handleHint()}
          />}
          strikes={strikes}
        />
        <ChallengeAnswerSlots answers={answers} />
        <ChallengeGuessInput
          prompt={challenge.description}
          disabled={outcome !== null || restarting}
          onGuess={submitGuess}
        />
        <ChallengeWrongGuesses guesses={wrongGuesses} />
        {hintError && <p className="challenge-guess__error" role="alert">{hintError}</p>}
        {restartError && <p className="challenge-guess__error" role="alert">{restartError}</p>}
      </div>
      {/* Outside the content box: that box is moved with a transform, which would trap and hide fixed overlays. */}
      {heartPromptOpen && !watchingHeartAd && (
        <NoHeartsPrompt
          onClose={() => setHeartPromptOpen(false)}
          onWatchAd={() => setWatchingHeartAd(true)}
        />
      )}
      {heartPromptOpen && watchingHeartAd && (
        <RewardedAdModal
          onClose={() => { setWatchingHeartAd(false); setHeartPromptOpen(false) }}
          onReward={rewardHeartAndRetry}
        />
      )}
      {watchingHintAd && (
        <RewardedAdModal onClose={() => setWatchingHintAd(false)} onReward={rewardHint} />
      )}
      <BottomNavigation activePage="games" onNavigate={(page) => requestLeave(() => onNavigate(page))} />
      {pendingLeave && (
        <div
          className="leave-confirm"
          onKeyDown={(event) => { if (event.key === 'Escape') setPendingLeave(null) }}
          role="presentation"
        >
          <section
            aria-describedby="leave-confirm-body"
            aria-labelledby="leave-confirm-title"
            aria-modal="true"
            className="leave-confirm__card"
            role="dialog"
          >
            <h2 id="leave-confirm-title">هل تريد الخروج؟</h2>
            <p id="leave-confirm-body">إذا خرجت الآن من التحدي ستخسر قلباً.</p>
            <button
              autoFocus
              className="pixel-button pixel-button--play leave-confirm__button"
              onClick={() => setPendingLeave(null)}
              type="button"
            >
              تابع اللعب
            </button>
            <button
              className="pixel-button leave-confirm__button leave-confirm__button--leave"
              onClick={() => pendingLeave.run()}
              type="button"
            >
              اخرج واخسر قلباً
            </button>
          </section>
        </div>
      )}
      {outcome && (
        <div className="challenge-result-overlay">
          {soundOn && (
            <audio
              autoPlay
              loop={false}
              ref={(element) => { if (element) element.volume = volume / 100 }}
              src={outcome === 'won' ? '/audio-win.mp3' : '/audio-lose.mp3'}
            />
          )}
          <div className="challenge-result-stack">
            {outcome === 'lost' && (
              // The space is kept while the hearts are being read, so the card doesn't jump.
              <div className="challenge-result-stack__hearts">
                {heartsLeft !== null && <LoseHeartBreak heartsLeft={heartsLeft} />}
              </div>
            )}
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
                muted={!soundOn}
                playsInline
                ref={(element) => { if (element) element.volume = volume / 100 }}
                src={outcome === 'won' ? '/videos/win-card.webm' : '/videos/lose-full.webm'}
              />
              <button
                aria-label="العب مرة أخرى"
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
            {restartError && <p className="challenge-result-notice" role="alert">{restartError}</p>}
          </div>
        </div>
      )}
    </main>
  )
}

export default ChallengePlayPage
