import AccountControl from '../../components/AccountControl'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'

type HomePageProps = {
  onStartPlaying: () => void
  onNavigate: (page: AppPage) => void
}

function HomePage({ onStartPlaying, onNavigate }: HomePageProps) {
  return (
    <main className="home-page" lang="ar" dir="rtl">
      <AccountControl />
      <section className="arcade" aria-label="توب تن">
        <div className="arcade__screen">
          <div className="hero-art" aria-hidden="true">
            <span className="sparkle sparkle--top">+</span>
            <img className="mascot" src="/assets/mascot.png" alt="" />
            <span className="sparkle sparkle--bottom">+</span>
          </div>
          <h1 className="game-title">توب تن</h1>
        </div>
        <div className="home-controls">
          <div className="home-actions">
            <button className="pixel-button pixel-button--play" type="button" onClick={onStartPlaying}>
              ابدأ اللعب
            </button>
            <button className="pixel-button pixel-button--challenge" type="button">
              تحدي اليوم
            </button>
          </div>
          <section className="leaderboard" aria-labelledby="leaderboard-title">
            <h2 id="leaderboard-title">المتصدرون</h2>
          </section>
        </div>
      </section>
      <BottomNavigation activePage="home" layout="page" onNavigate={onNavigate} />
    </main>
  )
}

export default HomePage
