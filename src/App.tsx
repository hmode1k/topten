import { useEffect, useRef, useState } from 'react'
import type { AppPage } from './components/BottomNavigation'
import './App.css'
import { useAuth } from './auth/AuthContext'
import AboutContent from './features/about/AboutContent'
import LegalLinks from './features/about/LegalLinks'
import './features/about/about.css'
import LinkExpiredNotice from './features/auth/LinkExpiredNotice'
import PasswordRecoveryDialog from './features/auth/PasswordRecoveryDialog'
import GamesPage from './features/games/GamesPage'
import HomePage from './features/home/HomePage'
import ProfilePage from './features/profile/ProfilePage'
import SuggestionsPage from './features/suggestions/SuggestionsPage'
import PublicProfilePage from './features/player/PublicProfilePage'
import { parsePlayerPath } from './features/player/api'
import LeaderboardPage from './features/leaderboard/LeaderboardPage'
import HowToPlayPage from './features/how-to-play/HowToPlayPage'
import type { GameChallenge } from './features/games/data'
import { openedWithExpiredLink } from './lib/supabase'

function AppScreens() {
  const { user, loading, passwordRecovery, guestError, guestDetail, retryGuest } = useAuth()
  const [page, setPage] = useState<AppPage>('home')
  // Today's daily challenge chosen on the home screen; the games page starts it and then clears this.
  const [dailyToStart, setDailyToStart] = useState<GameChallenge | null>(null)

  // A player's public profile lives at /user/<number>; the address changes when one is opened, so the link can be shared.
  const [viewedPlayer, setViewedPlayer] = useState<number | null>(() => parsePlayerPath(window.location.pathname))
  const openedInApp = useRef(false)

  useEffect(() => {
    function handlePopState() {
      setViewedPlayer(parsePlayerPath(window.location.pathname))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function openPlayer(publicId: number) {
    window.history.pushState({ player: true }, '', `/user/${publicId}`)
    openedInApp.current = true
    setViewedPlayer(publicId)
  }

  function closePlayer() {
    // Opened from the leaderboard: go back one step. Opened from a shared link: there is nothing behind it, so go home.
    if (openedInApp.current && (window.history.state as { player?: boolean } | null)?.player) {
      openedInApp.current = false
      window.history.back()
    } else {
      window.history.replaceState(null, '', '/')
      setViewedPlayer(null)
    }
  }

  function leavePlayerTo(nextPage: AppPage) {
    openedInApp.current = false
    window.history.replaceState(null, '', '/')
    setViewedPlayer(null)
    setPage(nextPage)
  }

  if (loading) {
    // The name and a short description show here too, so a visitor (or a checker) who sees this screen still learns what the site is.
    return (
      <main className="auth-loading" lang="ar" dir="rtl">
        <div className="auth-loading__box">
          <AboutContent />
          <p className="auth-loading__wait" role="status">
            لحظة من فضلك
            <span aria-hidden="true" className="auth-loading__dots"><span>.</span><span>.</span><span>.</span></span>
          </p>
        </div>
        <footer className="legal-footer"><LegalLinks /></footer>
      </main>
    )
  }

  // The automatic guest sign-in failed (no connection, failed check): there is no player yet, so offer to retry.
  if (!user) {
    return (
      <main className="auth-loading" lang="ar" dir="rtl">
        <div className="auth-loading__box">
          <AboutContent />
          <p role="alert">{guestError || 'تعذّر بدء اللعب الآن.'}</p>
          <button className="auth-primary" onClick={retryGuest} type="button">إعادة المحاولة</button>
          {guestDetail && <p className="auth-loading__detail" dir="ltr">{guestDetail}</p>}
        </div>
        <footer className="legal-footer"><LegalLinks /></footer>
      </main>
    )
  }

  // The player opened the reset link from the email: choose a new password before anything else.
  if (passwordRecovery) {
    return (
      <main className="auth-loading" lang="ar" dir="rtl">
        <PasswordRecoveryDialog />
      </main>
    )
  }

  if (viewedPlayer !== null) {
    return <>
      <PublicProfilePage onBack={closePlayer} onNavigate={leavePlayerTo} publicId={viewedPlayer} />
    </>
  }

  if (page === 'games') {
    return <>
      <GamesPage
        dailyToStart={dailyToStart}
        onDailyStartHandled={() => setDailyToStart(null)}
        onNavigate={setPage}
      />
    </>
  }

  if (page === 'profile') {
    return (
      <>
        <ProfilePage onBack={() => setPage('home')} />
      </>
    )
  }

  if (page === 'suggestions') {
    return <>
      <SuggestionsPage onNavigate={setPage} />
    </>
  }

  if (page === 'leaders') {
    return <>
      <LeaderboardPage onNavigate={setPage} onOpenPlayer={openPlayer} />
    </>
  }

  if (page === 'how-to-play') {
    return <>
      <HowToPlayPage onNavigate={setPage} />
    </>
  }

  return (
    <>
      <HomePage
        onStartPlaying={() => setPage('games')}
        onStartDaily={(challenge) => { setDailyToStart(challenge); setPage('games') }}
        onNavigate={setPage}
        onOpenPlayer={openPlayer}
      />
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
