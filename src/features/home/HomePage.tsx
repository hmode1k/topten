import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import PlayerStatusBar from '../../components/PlayerStatusBar'
import AuthDialog from '../auth/AuthDialog'
import { fetchTodayChallenge, type TodayChallenge } from '../games/catalog'
import { formatTimeUntil, type GameChallenge } from '../games/data'
import HomeLeaderboard from './HomeLeaderboard'
import SettingsButton from '../settings/SettingsButton'
import SettingsModal from '../settings/SettingsModal'
import HelpButton from '../tour/HelpButton'
import HomeTour from '../tour/HomeTour'
import { hasSeenTour, markTourSeen } from '../tour/tourSeen'

type HomePageProps = {
  onStartPlaying: () => void
  onStartDaily: (challenge: GameChallenge) => void
  onNavigate: (page: AppPage) => void
  onOpenPlayer: (publicId: number) => void
}

// How long the small message under the daily challenge button stays on screen.
const NOTICE_MS = 4000

function HomePage({ onStartPlaying, onStartDaily, onNavigate, onOpenPlayer }: HomePageProps) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const isGuest = user?.is_anonymous === true
  const [today, setToday] = useState<TodayChallenge | null>(null)
  const [todayLoading, setTodayLoading] = useState(false)
  const [todayFailed, setTodayFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [dailyNotice, setDailyNotice] = useState('')
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => {
    if (!userId) {
      setToday(null)
      return
    }
    let current = true
    setTodayLoading(true)
    setTodayFailed(false)
    fetchTodayChallenge()
      .then((result) => { if (current) setToday(result) })
      .catch((error: unknown) => {
        console.error('Could not load the daily challenge:', error)
        if (current) setTodayFailed(true)
      })
      .finally(() => { if (current) setTodayLoading(false) })
    return () => { current = false }
  }, [userId, reloadKey])

  // The first time the game is opened, the tour starts by itself (a moment later, so the screen has settled).
  // It is marked as seen right away, so closing the page half way never makes it come back again and again.
  useEffect(() => {
    if (hasSeenTour()) return
    const timer = window.setTimeout(() => {
      markTourSeen()
      setTourOpen(true)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!dailyNotice) return
    const timer = window.setTimeout(() => setDailyNotice(''), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [dailyNotice])

  function handleDailyClick() {
    if (todayLoading) return
    if (!today) {
      if (todayFailed) {
        setDailyNotice('تعذّر تحميل تحدي اليوم. جرّب مرة أخرى.')
        setReloadKey((key) => key + 1)
      }
      return
    }
    if (!today.challenge) {
      setDailyNotice('لا يوجد تحدٍّ لليوم الآن. عُد بعد قليل.')
      return
    }
    if (today.result) {
      setDailyNotice(`لعبت تحدي اليوم. التحدي الجديد بعد ${formatTimeUntil(today.secondsUntilNext)}.`)
      return
    }
    onStartDaily(today.challenge)
  }

  return (
    <main className="home-page" lang="ar" dir="rtl">
      <PlayerStatusBar onLogin={isGuest ? () => setAuthOpen(true) : undefined} onOpenProfile={() => onNavigate('profile')} />
      <SettingsButton onClick={() => setSettingsOpen(true)} />
      <HelpButton onClick={() => setTourOpen(true)} />
      <section className="arcade" aria-label="Top Ten">
        <div className="arcade__screen">
          <div className="hero-art" aria-hidden="true">
            <span className="sparkle sparkle--top">+</span>
            <img className="mascot" src="/assets/mascot.png" alt="" />
            <span className="sparkle sparkle--bottom">+</span>
          </div>
          <h1 className="game-title" dir="ltr" lang="en">Top Ten</h1>
        </div>
        <div className="home-controls">
          <div className="home-actions">
            <button className="pixel-button pixel-button--play" data-tour="play" type="button" onClick={onStartPlaying}>
              ابدأ اللعب
            </button>
            <button className="pixel-button pixel-button--challenge" data-tour="daily" type="button" onClick={handleDailyClick}>
              {today?.result && (
                <span
                  aria-label={today.result === 'won' ? 'فزت بتحدي اليوم' : 'خسرت تحدي اليوم'}
                  className={`daily-mark daily-mark--${today.result}`}
                  role="img"
                >
                  {today.result === 'won' ? '✔' : '✖'}
                </span>
              )}
              تحدي اليوم
            </button>
            {dailyNotice && <p className="daily-notice" role="status">{dailyNotice}</p>}
          </div>
          <HomeLeaderboard onOpenAll={() => onNavigate('leaders')} onOpenPlayer={onOpenPlayer} />
        </div>
      </section>
      <BottomNavigation activePage="home" onNavigate={onNavigate} />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {tourOpen && <HomeTour onClose={() => setTourOpen(false)} />}
      {authOpen && isGuest && user && <AuthDialog onClose={() => setAuthOpen(false)} user={user} />}
    </main>
  )
}

export default HomePage
