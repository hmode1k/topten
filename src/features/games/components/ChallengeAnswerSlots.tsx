type ChallengeAnswerSlotsProps = {
  answers: Array<string | null>
}

function ChallengeAnswerSlots({ answers }: ChallengeAnswerSlotsProps) {
  return (
    <section className="challenge-answer-grid" aria-label="خانات الإجابات" aria-live="polite">
      {answers.map((answer, index) => {
        const isAnswered = answer !== null

        return (
          <div
            className={`challenge-answer-slot${isAnswered ? ' is-answered' : ''}`}
            key={index}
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
