const answerCount = 10

function ChallengeAnswerSlots() {
  return (
    <section className="challenge-answer-grid" aria-label="خانات الإجابات">
      {Array.from({ length: answerCount }, (_, index) => (
        <div className="challenge-answer-slot" key={index}>
          <span className="challenge-answer-slot__number">{index + 1}</span>
          <span className="challenge-answer-slot__placeholder" aria-hidden="true">؟؟؟</span>
        </div>
      ))}
    </section>
  )
}

export default ChallengeAnswerSlots
