type ChallengeNumberBadgeProps = {
  available: boolean
}

const tenPixels = [
  [1, 0], [4, 0], [5, 0], [6, 0],
  [0, 1], [1, 1], [4, 1], [6, 1],
  [1, 2], [4, 2], [6, 2],
  [1, 3], [4, 3], [6, 3],
  [0, 4], [1, 4], [2, 4], [4, 4], [5, 4], [6, 4],
] as const

function ChallengeNumberBadge({ available }: ChallengeNumberBadgeProps) {
  return (
    <span className={`challenge-card__badge${available ? ' challenge-card__badge--available' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 7 5" shapeRendering="crispEdges" focusable="false">
        {tenPixels.map(([x, y]) => (
          <rect height="1" key={`${x}-${y}`} width="1" x={x} y={y} />
        ))}
      </svg>
    </span>
  )
}

export default ChallengeNumberBadge
