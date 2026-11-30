import type { DemoAnswer } from '../demoAnswers'

type ChallengeAnswerSlotsProps = {
  answers: DemoAnswer[]
  foundAnswerIds: string[]
}

function ChallengeAnswerSlots({ answers, foundAnswerIds }: ChallengeAnswerSlotsProps) {
  return (
    <section className="challenge-answer-grid" aria-label="خانات الإجابات">
      {answers.map((answer, index) => {
        const isAnswered = foundAnswerIds.includes(answer.id)

        return (
          <div
            className={`challenge-answer-slot${isAnswered ? ' is-answered' : ''}`}
            key={answer.id}
          >
            <span className="challenge-answer-slot__number">{index + 1}</span>
            <span className="challenge-answer-slot__placeholder">
              {isAnswered ? answer.label : '؟؟؟'}
            </span>
          </div>
        )
      })}
    </section>
  )
}

export default ChallengeAnswerSlots
