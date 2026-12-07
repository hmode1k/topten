import './BottomNavigation.css'

export type AppPage = 'home' | 'games' | 'how-to-play' | 'profile' | 'suggestions' | 'leaders'

type BottomNavigationProps = {
  activePage: AppPage
  onNavigate: (page: AppPage) => void
}

const navigationItems = [
  { id: 'how-to-play', label: 'كيف ألعب', icon: '/navicons/howto.svg', activeIcon: '/navicons/howto-green.svg' },
  { id: 'games', label: 'الألعاب', icon: '/navicons/games.svg', activeIcon: '/navicons/games-green.svg' },
  { id: 'home', label: 'الرئيسية', icon: '/navicons/home.svg', activeIcon: '/navicons/home-green.svg' },
  { id: 'suggestions', label: 'اقتراحات', icon: '/navicons/today.svg', activeIcon: '/navicons/today-green.svg' },
  { id: 'leaders', label: 'المتصدرون', icon: '/navicons/leaderboard.svg', activeIcon: '/navicons/leaderboard-green.svg' },
] as const

function BottomNavigation({
  activePage,
  onNavigate,
}: BottomNavigationProps) {
  return (
    <>
    <nav className="bottom-nav" aria-label="التنقل الرئيسي">
      {navigationItems.map((item) => {
        const page = item.id === 'home' || item.id === 'games' || item.id === 'how-to-play' || item.id === 'suggestions' || item.id === 'leaders'
          ? item.id
          : null
        const isActive = item.id === activePage

        return (
          <button
            className="bottom-nav__item"
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            disabled={page === null}
            onClick={() => page && onNavigate(page)}
          >
            <img
              alt=""
              aria-hidden="true"
              className="nav-icon"
              src={isActive ? item.activeIcon : item.icon}
            />
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
    </>
  )
}

export default BottomNavigation
