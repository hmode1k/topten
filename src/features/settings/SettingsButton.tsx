// A small pixel gear drawn from a grid, so it matches the game's pixel look.
const GEAR_ROWS = [
  '....###....',
  '.##.###.##.',
  '.#########.',
  '..#######..',
  '####...####',
  '####...####',
  '####...####',
  '..#######..',
  '.#########.',
  '.##.###.##.',
  '....###....',
]

type SettingsButtonProps = {
  onClick: () => void
}

function SettingsButton({ onClick }: SettingsButtonProps) {
  return (
    <button aria-label="الإعدادات" className="settings-button" onClick={onClick} type="button">
      <svg aria-hidden="true" shapeRendering="crispEdges" viewBox="0 0 11 11">
        {GEAR_ROWS.flatMap((row, y) =>
          [...row].map((cell, x) =>
            cell === '#' ? <rect fill="#f4edff" height="1" key={`${x}-${y}`} width="1" x={x} y={y} /> : null,
          ),
        )}
      </svg>
    </button>
  )
}

export default SettingsButton
