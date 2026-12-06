// Small pixel icons for the profile page, drawn as squares so they stay sharp at any size.

type PixelProps = { size?: number; className?: string }

function Pixels({ rows, colors, size = 20, className }: PixelProps & { rows: string[]; colors: Record<string, string> }) {
  return (
    <svg aria-hidden="true" className={className} height={size} shapeRendering="crispEdges" viewBox="0 0 8 8" width={size}>
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => (colors[cell] ? <rect fill={colors[cell]} height="1" key={`${x}-${y}`} width="1" x={x} y={y} /> : null)),
      )}
    </svg>
  )
}

export function TickIcon(props: PixelProps) {
  return (
    <Pixels
      {...props}
      colors={{ '#': '#42dc7f' }}
      rows={['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........']}
    />
  )
}

export function CrossIcon(props: PixelProps) {
  return (
    <Pixels
      {...props}
      colors={{ '#': '#ff6b8e' }}
      rows={['##....##', '###..###', '.######.', '..####..', '..####..', '.######.', '###..###', '##....##']}
    />
  )
}

export function MissedIcon(props: PixelProps) {
  return <Pixels {...props} colors={{ '#': '#6f5aa8' }} rows={['........', '........', '........', '.######.', '.######.', '........', '........', '........']} />
}

export function FlameIcon(props: PixelProps) {
  return (
    <Pixels
      {...props}
      colors={{ '#': '#ff8a3d', y: '#ffd24a' }}
      rows={['...#....', '..##....', '..###.#.', '.######.', '.##yy##.', '###yy###', '###yy###', '.######.']}
    />
  )
}

export function TrophyIcon(props: PixelProps) {
  return (
    <Pixels
      {...props}
      colors={{ '#': '#ffe27a' }}
      rows={['########', '#.####.#', '#.####.#', '.######.', '..####..', '...##...', '..####..', '.######.']}
    />
  )
}
