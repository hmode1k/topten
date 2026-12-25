import { useState } from 'react'

type ChallengeAnswerSlotsProps = {
  answers: Array<string | null>
}

// Answers longer than this are written smaller on two lines; tapping (or hovering) one shows it in full.
const LONG_ANSWER_LENGTH = 14

function ChallengeAnswerSlots({ answers }: ChallengeAnswerSlotsProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section className="challenge-answer-grid" aria-label="خانات الإجابات" aria-live="polite">
      {answers.map((answer, index) => {
        const isAnswered = answer !== null
        const isLong = isAnswered && answer.length > LONG_ANSWER_LENGTH
        const isOpen = isLong && openIndex === index
        const className = `challenge-answer-slot${isAnswered ? ' is-answered' : ''}${isLong ? ' is-long' : ''}${isOpen ? ' is-open' : ''}`

        return (
          <div
            className={className}
            key={index}
            onClick={isLong ? () => setOpenIndex(isOpen ? null : index) : undefined}
            onBlur={isLong ? () => setOpenIndex((current) => (current === index ? null : current)) : undefined}
            onKeyDown={isLong ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setOpenIndex(isOpen ? null : index)
              } else if (event.key === 'Escape') {
                setOpenIndex(null)
              }
            } : undefined}
            role={isLong ? 'button' : undefined}
            tabIndex={isLong ? 0 : undefined}
            title={isLong ? answer : undefined}
          >
            <span className="challenge-answer-slot__number">{index + 1}</span>
            <span className="challenge-answer-slot__placeholder">
              {answer ?? '؟؟؟'}
            </span>
          </div>
        )
      })}
    </section>
  )
}

export default ChallengeAnswerSlots
