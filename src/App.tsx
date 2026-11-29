import './App.css'

type AccountControlProps = {
  avatarUrl?: string
}

function AccountControl({ avatarUrl }: AccountControlProps) {
  if (avatarUrl) {
    return (
      <button className="account-control account-control--profile" type="button" aria-label="الملف الشخصي">
        <img src={avatarUrl} alt="" />
      </button>
    )
  }

  return (
    <button className="account-control" type="button" aria-label="تسجيل الدخول">
      <img src="/assets/login-button.png" alt="" />
    </button>
  )
}

function App() {
  return (
    <main className="home-page" lang="ar" dir="rtl">
      <AccountControl />
      <section className="arcade" aria-label="توب تن">
        <div className="arcade__top" aria-hidden="true">
          <span className="pixel-studs" />
          <span className="pixel-studs" />
        </div>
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
            <button className="pixel-button pixel-button--play" type="button">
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
        <nav className="bottom-nav" aria-label="التنقل الرئيسي">
          <button className="bottom-nav__item" type="button" aria-current="page">
            <span className="nav-icon" aria-hidden="true">⌂</span>
            <span>الرئيسية</span>
          </button>
          <button className="bottom-nav__item" type="button">
            <span className="nav-icon" aria-hidden="true">▤</span>
            <span>الألعاب</span>
          </button>
          <button className="bottom-nav__item" type="button">
            <span className="nav-icon" aria-hidden="true">ϟ</span>
            <span>اليوم</span>
          </button>
          <button className="bottom-nav__item" type="button">
            <span className="nav-icon" aria-hidden="true">♜</span>
            <span>المتصدرون</span>
          </button>
          <button className="bottom-nav__item" type="button">
            <span className="nav-icon" aria-hidden="true">⚑</span>
            <span>كيف ألعب</span>
          </button>
        </nav>
        <div className="arcade__bottom" aria-hidden="true">
          <span className="pixel-studs" />
          <span className="pixel-studs" />
        </div>
      </section>
    </main>
  )
}

export default App
