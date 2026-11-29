import { useState } from 'react'
import type { AppPage } from './components/BottomNavigation'
import './App.css'
import GamesPage from './features/games/GamesPage'
import HomePage from './features/home/HomePage'
import HowToPlayPage from './features/how-to-play/HowToPlayPage'

function App() {
  const [page, setPage] = useState<AppPage>('home')

  if (page === 'games') {
    return <GamesPage onNavigate={setPage} />
  }

  if (page === 'how-to-play') {
    return <HowToPlayPage onNavigate={setPage} />
  }

  return (
    <HomePage
      onStartPlaying={() => setPage('games')}
      onNavigate={setPage}
    />
  )
}

export default App
