import { useEffect, useRef, useState, type FormEvent } from 'react'
import { friendlyError } from '../../../lib/errors'

/** 'duplicate' means the answer was already found: nothing changes, and the player gets a short message. */
export type GuessResult = 'correct' | 'wrong' | 'duplicate' | null

const DUPLICATE_MESSAGE = 'وجدت هذه الإجابة من قبل.'
const NOTICE_MS = 1500

// Keep in sync with the length check in supabase/migrations/202611300005_limit_guess_length.sql
export const MAX_GUESS_LENGTH = 80

type ChallengeGuessInputProps = {
  prompt: string
  disabled?: boolean
  onGuess: (guess: string) => GuessResult | Promise<GuessResult>
}

function ChallengeGuessInput({
  prompt,
  disabled = false,
  onGuess,
}: ChallengeGuessInputProps) {
  const [guess, setGuess] = useState('')
  const [guessResult, setGuessResult] = useState<GuessResult>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [notice, setNotice] = useState('')
  const feedbackTimeout = useRef<number | undefined>(undefined)
  const noticeTimeout = useRef<number | undefined>(undefined)
  const inputRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const wasDisabled = useRef(disabled)

  // A new round re-enables the box: put the cursor back in it.
  useEffect(() => {
    if (wasDisabled.current && !disabled) inputRef.current?.focus()
    wasDisabled.current = disabled
  }, [disabled])

  useEffect(() => () => {
    window.clearTimeout(feedbackTimeout.current)
    window.clearTimeout(noticeTimeout.current)
  }, [])

  async function submitGuess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || submitting || !guess.trim()) return

    setSubmitting(true)
    setSubmitError('')
    try {
      const result = await onGuess(guess)
      setGuess('')
      setGuessResult(null)
      window.clearTimeout(noticeTimeout.current)
      if (result === 'duplicate') {
        // Nothing was guessed: show a short message instead of the green or red flash.
        setNotice(DUPLICATE_MESSAGE)
        noticeTimeout.current = window.setTimeout(() => setNotice(''), NOTICE_MS)
      } else {
        setNotice('')
        window.requestAnimationFrame(() => setGuessResult(result))
        window.clearTimeout(feedbackTimeout.current)
        feedbackTimeout.current = window.setTimeout(() => setGuessResult(null), 700)
      }
    } catch (error) {
      setSubmitError(friendlyError(error, 'تعذّر إرسال التخمين.'))
    } finally {
      setSubmitting(false)
      // Keep typing without tapping the box again, unless the player moved to something else.
      const active = document.activeElement
      if (active === document.body || active === submitRef.current || active === inputRef.current) {
        window.requestAnimationFrame(() => inputRef.current?.focus())
      }
    }
  }

  return (
    <section className="challenge-guess" aria-label="أدخل تخمينك">
      <p className="challenge-guess__prompt">{prompt}</p>
      <form className="challenge-guess__controls" onSubmit={submitGuess}>
        <input
          aria-label="اكتب اسم إجابتك"
          autoComplete="off"
          className={`challenge-guess__field${guessResult ? ` is-${guessResult}` : ''}`}
          disabled={disabled}
          maxLength={MAX_GUESS_LENGTH}
          onChange={(event) => setGuess(event.target.value)}
          placeholder="اكتب تخمينك..."
          readOnly={submitting}
          ref={inputRef}
          type="text"
          value={guess}
        />
        <button
          aria-label="جرّب"
          className="pixel-button pixel-button--play challenge-guess__submit"
          disabled={disabled || submitting}
          // Tapping the button must not pull focus (and the phone keyboard) away from the box.
          onMouseDown={(event) => event.preventDefault()}
          ref={submitRef}
          type="submit"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M9 2h6v6h4v4h-4v10H9V12H5V8h4z" fill="currentColor" />
          </svg>
        </button>
      </form>
      {/* Spoken result for screen readers; the green or red flash is not enough on its own. */}
      <p className="sr-only" role="status">
        {guessResult === 'correct' ? 'إجابة صحيحة' : guessResult === 'wrong' ? 'إجابة خاطئة' : ''}
      </p>
      {notice && <p className="challenge-guess__notice" role="status">{notice}</p>}
      {submitError && <p className="challenge-guess__error" role="alert">{submitError}</p>}
    </section>
  )
}

export default ChallengeGuessInput
