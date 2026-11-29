export type AppPage = 'home' | 'games' | 'how-to-play'

type BottomNavigationProps = {
  activePage: AppPage
  layout?: 'cabinet' | 'page'
  onNavigate: (page: AppPage) => void
}

const navigationItems = [
  { id: 'home', label: 'الرئيسية', icon: '⌂' },
  { id: 'games', label: 'الألعاب', icon: '▤' },
  { id: 'today', label: 'اليوم', icon: 'ϟ' },
  { id: 'leaders', label: 'المتصدرون', icon: '♜' },
  { id: 'how-to-play', label: 'كيف ألعب', icon: '⚑' },
] as const

function BottomNavigation({
  activePage,
  layout = 'cabinet',
  onNavigate,
}: BottomNavigationProps) {
  return (
    <nav className={`bottom-nav bottom-nav--${layout}`} aria-label="التنقل الرئيسي">
      {navigationItems.map((item) => {
        const page = item.id === 'home' || item.id === 'games' || item.id === 'how-to-play'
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
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

export default BottomNavigation
