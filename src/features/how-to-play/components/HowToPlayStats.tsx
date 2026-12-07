const stats = [
  { value: '10', label: 'خانات للحل' },
  { value: '5', label: 'أخطاء حتى الخسارة' },
]

function HowToPlayStats() {
  return (
    <div className="how-to-play-stats" aria-label="ملخص التحدي">
      {stats.map((stat) => (
        <div className="how-to-play-stats__item" key={stat.label}>
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
    </div>
  )
}

export default HowToPlayStats
