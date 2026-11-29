import BottomNavigation from '../../components/BottomNavigation'

type GamesPageProps = {
  onNavigate: (page: 'home' | 'games') => void
}

function GamesPage({ onNavigate }: GamesPageProps) {
  return (
    <main className="games-page" lang="ar" dir="rtl">
      <h1>ابدأ اللعب</h1>
      <BottomNavigation activePage="games" layout="page" onNavigate={onNavigate} />
    </main>
  )
}

export default GamesPage
