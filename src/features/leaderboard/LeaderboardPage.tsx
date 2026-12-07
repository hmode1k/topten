import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import { friendlyError } from '../../lib/errors'
import AvatarImage from '../avatars/AvatarImage'
import GamesHeader from '../games/components/GamesHeader'
import { fetchLeaderboard, type Leaderboard, type LeaderboardEntry, type LeaderboardPeriod } from './api'
import '../games/games.css'
import './leaderboard.css'

type LeaderboardPageProps = {
  onNavigate: (page: AppPage) => void
  onOpenPlayer: (publicId: number) => void
}

const PERIODS: Array<{ id: LeaderboardPeriod; label: string }> = [
  { id: 'weekly', label: 'هذا الأسبوع' },
  { id: 'all', label: 'كل الوقت' },
]

/** "ينتهي بعد 3 أيام" style text for the weekly board. */
function resetText(resetsAt: string | null): string {
  if (!resetsAt) return ''
  const msLeft = new Date(resetsAt).getTime() - Date.now()
  if (msLeft <= 0) return 'يتجدد بعد قليل'
  const hours = Math.ceil(msLeft / 3_600_000)
  if (hours < 24) return `يتجدد بعد ${hours} ساعة`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'يتجدد بعد يوم' : `يتجدد بعد ${days} أيام`
}

type OpenPlayer = (publicId: number) => void

function PodiumSpot({ entry, place, onOpen }: { entry: LeaderboardEntry | undefined; place: 1 | 2 | 3; onOpen: OpenPlayer }) {
  if (!entry) return <div className={`lb-podium__spot lb-podium__spot--${place} is-empty`} />
  return (
    <button
      aria-label={`ملف ${entry.name}`}
      className={`lb-podium__spot lb-podium__spot--${place}${entry.is_me ? ' is-me' : ''}`}
      disabled={entry.public_id === null}
      onClick={() => { if (entry.public_id !== null) onOpen(entry.public_id) }}
      type="button"
    >
      <div className="lb-podium__avatar"><AvatarImage avatarId={entry.avatar_id} /></div>
      <span className="lb-podium__name">{entry.name}</span>
      <div className="lb-podium__block">
        <span className="lb-podium__place">{place}</span>
        <span className="lb-podium__score">{entry.score}</span>
      </div>
    </button>
  )
}

function Row({ entry, onOpen }: { entry: LeaderboardEntry; onOpen: OpenPlayer }) {
  return (
    <li>
      <button
        aria-label={`ملف ${entry.name}`}
        className={`lb-row${entry.is_me ? ' is-me' : ''}`}
        disabled={entry.public_id === null}
        onClick={() => { if (entry.public_id !== null) onOpen(entry.public_id) }}
        type="button"
      >
        <span className="lb-row__rank">{entry.rank}</span>
        <span className="lb-row__avatar"><AvatarImage avatarId={entry.avatar_id} /></span>
        <span className="lb-row__name">{entry.name}{entry.is_me ? ' (أنت)' : ''}</span>
        <span className="lb-row__score">{entry.score}</span>
      </button>
    </li>
  )
}

function LeaderboardPage({ onNavigate, onOpenPlayer }: LeaderboardPageProps) {
  const { user } = useAuth()
  const isGuest = !user || user.is_anonymous === true
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly')
  const [board, setBoard] = useState<Leaderboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let current = true
    setLoading(true)
    setError('')
    fetchLeaderboard(period)
      .then((result) => { if (current) { setBoard(result); setLoading(false) } })
      .catch((loadError: unknown) => {
        if (!current) return
        setError(friendlyError(loadError, 'تعذّر تحميل المتصدرين.'))
        setLoading(false)
      })
    return () => { current = false }
  }, [period, reloadKey])

  const entries = board?.entries ?? []
  const top = entries.slice(0, 3)
  const rest = entries.slice(3)
  const meOutside = board?.me && !entries.some((entry) => entry.is_me) ? board.me : null

  return (
    <main className="games-page leaderboard-page" lang="ar" dir="rtl">
      <div className="games-page__content leaderboard-page__content">
        <GamesHeader title="المتصدرون" subtitle="من حلّ أكبر عدد من التحديات؟" />

        <div className="lb-tabs" role="group" aria-label="نوع الترتيب">
          {PERIODS.map((item) => (
            <button
              aria-pressed={period === item.id}
              className={`lb-tabs__button${period === item.id ? ' is-selected' : ''}`}
              key={item.id}
              onClick={() => setPeriod(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        {period === 'weekly' && board?.resets_at && <p className="lb-note">{resetText(board.resets_at)}</p>}

        <div className="lb-scroll">
          {loading && <p className="lb-note lb-note--center">لحظة…</p>}
          {!loading && error && (
            <div className="lb-note lb-note--center" role="alert">
              <p>{error}</p>
              <button className="lb-retry" onClick={() => setReloadKey((key) => key + 1)} type="button">جرّب مرة أخرى</button>
            </div>
          )}
          {!loading && !error && entries.length === 0 && (
            <p className="lb-note lb-note--center">
              {period === 'weekly' ? 'لم يحلّ أحد تحدياً هذا الأسبوع بعد. كن الأول!' : 'لا يوجد متصدرون بعد. كن الأول!'}
            </p>
          )}
          {!loading && !error && entries.length > 0 && (
            <>
              <div className="lb-podium" aria-label="أول ثلاثة">
                <PodiumSpot entry={top[1]} onOpen={onOpenPlayer} place={2} />
                <PodiumSpot entry={top[0]} onOpen={onOpenPlayer} place={1} />
                <PodiumSpot entry={top[2]} onOpen={onOpenPlayer} place={3} />
              </div>
              {rest.length > 0 && <ol className="lb-list">{rest.map((entry) => <Row entry={entry} key={entry.rank} onOpen={onOpenPlayer} />)}</ol>}
            </>
          )}
          {isGuest && !loading && (
            <p className="lb-note lb-note--center">أنشئ حساباً لتظهر في المتصدرين.</p>
          )}
        </div>

        {meOutside && (
          <ol className="lb-list lb-list--me" aria-label="ترتيبك">
            <Row entry={meOutside} onOpen={onOpenPlayer} />
          </ol>
        )}
      </div>
      <BottomNavigation activePage="leaders" onNavigate={onNavigate} />
    </main>
  )
}

export default LeaderboardPage
