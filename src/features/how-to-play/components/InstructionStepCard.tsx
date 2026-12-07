export type InstructionExample = 'answer-slots' | 'guess' | 'results'

type InstructionStepCardProps = {
  number: number
  title: string
  description: string
  example?: InstructionExample
}

function StepExample({ example }: { example?: InstructionExample }) {
  if (!example) return null
  if (example === 'answer-slots') {
    return (
      <div className="instruction-example instruction-example--slots" aria-hidden="true">
        {Array.from({ length: 10 }, (_, index) => <span key={index} />)}
      </div>
    )
  }

  if (example === 'guess') {
    return (
      <div className="instruction-example instruction-example--guess" aria-hidden="true">
        <span className="instruction-example__guess">كريبر</span>
        <span className="instruction-example__swatch" />
      </div>
    )
  }

  return (
    <div className="instruction-example instruction-example--results" aria-hidden="true">
      <span className="instruction-result instruction-result--correct">
        رقم 3 <b>✓</b>
      </span>
      <span className="instruction-result instruction-result--wrong">
        غلط <b>×</b>
      </span>
    </div>
  )
}

function InstructionStepCard({ number, title, description, example }: InstructionStepCardProps) {
  return (
    <article className="instruction-step">
      <span className="instruction-step__number" aria-hidden="true">{number}</span>
      <div className="instruction-step__copy">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {example && <StepExample example={example} />}
    </article>
  )
}

export default InstructionStepCard
