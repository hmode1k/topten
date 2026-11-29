const attemptCount = 5

function ChallengeAttempts() {
  return (
    <section className="challenge-attempts" aria-labelledby="challenge-attempts-title">
      <h2 id="challenge-attempts-title">المحاولات</h2>
      <div className="challenge-attempts__markers" aria-label={`0 من ${attemptCount} محاولات مستخدمة`}>
        {Array.from({ length: attemptCount }, (_, index) => (
          <span aria-hidden="true" key={index} />
        ))}
      </div>
    </section>
  )
}

export default ChallengeAttempts
