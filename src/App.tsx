import { useState } from 'react'
import './App.css'
import GamesPage from './features/games/GamesPage'
import HomePage from './features/home/HomePage'

type Page = 'home' | 'games'

function App() {
  const [page, setPage] = useState<Page>('home')

  if (page === 'games') {
    return <GamesPage onNavigate={setPage} />
  }

  return (
    <HomePage
      onStartPlaying={() => setPage('games')}
      onNavigate={setPage}
    />
  )
}

export default App
