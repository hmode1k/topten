type GamesHeaderProps = {
  title: string
  subtitle: string
}

function GamesHeader({ title, subtitle }: GamesHeaderProps) {
  return (
    <header className="games-header">
      <div className="games-header__art" aria-hidden="true">
        <img src="/assets/mascot.png" alt="" />
      </div>
      <div className="games-header__copy">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </header>
  )
}

export default GamesHeader
