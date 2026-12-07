import { useState } from 'react'
import type { AppPage } from './components/BottomNavigation'
import './App.css'
import { useAuth } from './auth/AuthContext'
import AuthDialog from './features/auth/AuthDialog'
import LinkExpiredNotice from './features/auth/LinkExpiredNotice'
import PasswordRecoveryDialog from './features/auth/PasswordRecoveryDialog'
import GamesPage from './features/games/GamesPage'
import HomePage from './features/home/HomePage'
import ProfilePage from './features/profile/ProfilePage'
import SuggestionsPage from './features/suggestions/SuggestionsPage'
import LeaderboardPage from './features/leaderboard/LeaderboardPage'
import HowToPlayPage from './features/how-to-play/HowToPlayPage'
import type { GameChallenge } from './features/games/data'
import { openedWithExpiredLink } from './lib/supabase'

function AppScreens() {
  const { user, loading, passwordRecovery } = useAuth()
  const [page, setPage] = useState<AppPage>('home')
  // Today's daily challenge chosen on the home screen; the games page starts it and then clears this.
  const [dailyToStart, setDailyToStart] = useState<GameChallenge | null>(null)

  if (loading) {
    return <main className="auth-loading" lang="ar" dir="rtl">لحظة من فضلك…</main>
  }

  // The player opened the reset link from the email: choose a new password before anything else.
  if (passwordRecovery) {
    return (
      <main className="auth-loading" lang="ar" dir="rtl">
        <PasswordRecoveryDialog />
      </main>
    )
  }

  if (page === 'games') {
    return <>
      <GamesPage
        dailyToStart={dailyToStart}
        onDailyStartHandled={() => setDailyToStart(null)}
        onNavigate={setPage}
      />
      {!user && <AuthDialog initialView="welcome" user={user} />}
    </>
  }

  if (page === 'profile') {
    return (
      <>
        <ProfilePage onBack={() => setPage('home')} />
        {!user && <AuthDialog initialView="welcome" user={user} />}
      </>
    )
  }

  if (page === 'suggestions') {
    return <>
      <SuggestionsPage onNavigate={setPage} />
      {!user && <AuthDialog initialView="welcome" user={user} />}
    </>
  }

  if (page === 'leaders') {
    return <>
      <LeaderboardPage onNavigate={setPage} />
      {!user && <AuthDialog initialView="welcome" user={user} />}
    </>
  }

  if (page === 'how-to-play') {
    return <>
      <HowToPlayPage onNavigate={setPage} />
      {!user && <AuthDialog initialView="welcome" user={user} />}
    </>
  }

  return (
    <>
      <HomePage
        onStartPlaying={() => setPage('games')}
        onStartDaily={(challenge) => { setDailyToStart(challenge); setPage('games') }}
        onNavigate={setPage}
      />
      {!user && <AuthDialog initialView="welcome" user={user} />}
    </>
  )
}

function App() {
  // Shown over whatever screen is behind it when the player opened an expired or already-used email link.
  const [showExpiredNotice, setShowExpiredNotice] = useState(openedWithExpiredLink)
  return <>
    <AppScreens />
    {showExpiredNotice && <LinkExpiredNotice onClose={() => setShowExpiredNotice(false)} />}
  </>
}

export default App
