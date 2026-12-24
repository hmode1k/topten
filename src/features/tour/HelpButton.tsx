// A small pixel question mark, drawn from a grid like the settings gear, that reopens the home screen tour.
const MARK_ROWS = [
  '.#####.',
  '##...##',
  '##...##',
  '....##.',
  '...##..',
  '...##..',
  '.......',
  '...##..',
  '...##..',
]

type HelpButtonProps = {
  onClick: () => void
}

function HelpButton({ onClick }: HelpButtonProps) {
  return (
    <button aria-label="شرح اللعبة" className="help-button" data-tour="help" onClick={onClick} type="button">
      <svg aria-hidden="true" shapeRendering="crispEdges" viewBox="0 0 7 9">
        {MARK_ROWS.flatMap((row, y) =>
          [...row].map((cell, x) =>
            cell === '#' ? <rect fill="#f4edff" height="1" key={`${x}-${y}`} width="1" x={x} y={y} /> : null,
          ),
        )}
      </svg>
    </button>
  )
}

export default HelpButton
