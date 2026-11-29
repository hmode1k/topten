import type { ChallengeResult } from '../data'

type ChallengeNumberBadgeProps = {
  available: boolean
  result?: ChallengeResult
}

const tenPixels = [
  [1, 0], [4, 0], [5, 0], [6, 0],
  [0, 1], [1, 1], [4, 1], [6, 1],
  [1, 2], [4, 2], [6, 2],
  [1, 3], [4, 3], [6, 3],
  [0, 4], [1, 4], [2, 4], [4, 4], [5, 4], [6, 4],
] as const

const resultPixels = {
  won: [
    [0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0],
  ],
  lost: [
    [0, 0], [6, 0], [1, 1], [5, 1], [2, 2], [4, 2], [3, 3], [2, 4], [4, 4],
    [1, 5], [5, 5], [0, 6], [6, 6],
  ],
} as const

function ChallengeNumberBadge({ available, result }: ChallengeNumberBadgeProps) {
  const pixels = result ? resultPixels[result] : tenPixels
  const viewBox = result === 'lost' ? '0 0 7 7' : '0 0 7 5'
  const label = result === 'won' ? 'فزت بالتحدي' : result === 'lost' ? 'لم تفز بالتحدي' : 'تحدي من 10 أسئلة'

  return (
    <span
      className={`challenge-card__badge${available ? ' challenge-card__badge--available' : ''}${result ? ` challenge-card__badge--${result}` : ''}`}
      role="img"
      aria-label={label}
    >
      <svg viewBox={viewBox} shapeRendering="crispEdges" focusable="false" aria-hidden="true">
        {pixels.map(([x, y], index) => (
          <rect height="1" key={`${x}-${y}-${index}`} width="1" x={x} y={y} />
        ))}
      </svg>
    </span>
  )
}

export default ChallengeNumberBadge
