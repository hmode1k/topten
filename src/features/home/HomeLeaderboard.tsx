import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import AvatarImage from '../avatars/AvatarImage'
import { fetchLeaderboard, type LeaderboardEntry } from '../leaderboard/api'
import './home-leaderboard.css'

type HomeLeaderboardProps = {
  onOpenAll: () => void
  onOpenPlayer: (publicId: number) => void
}

const MEDALS = ['١', '٢', '٣']

/** The top three of this week on the home screen; tap a player for the profile, or the title for the full board. */
function HomeLeaderboard({ onOpenAll, onOpenPlayer }: HomeLeaderboardProps) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [top, setTop] = useState<LeaderboardEntry[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!userId) {
      setTop(null)
      return
    }
    let current = true
    setFailed(false)
    fetchLeaderboard('weekly')
      .then((board) => { if (current) setTop(board.entries.slice(0, 3)) })
      .catch((error: unknown) => {
        console.error('Could not load the home leaderboard:', error)
        if (current) setFailed(true)
      })
    return () => { current = false }
  }, [userId])

  return (
    <section className="leaderboard home-lb" aria-labelledby="leaderboard-title">
      <button className="home-lb__title" onClick={onOpenAll} type="button">
        <h2 id="leaderboard-title">المتصدرون هذا الأسبوع</h2>
        <span aria-hidden="true">›</span>
      </button>
      {top && top.length > 0 ? (
        <ol className="home-lb__list">
          {top.map((entry, index) => (
            <li key={entry.rank}>
              <button
                className="home-lb__player"
                disabled={entry.public_id === null}
                onClick={() => { if (entry.public_id !== null) onOpenPlayer(entry.public_id) }}
                type="button"
              >
                <span className="home-lb__rank">{MEDALS[index]}</span>
                <span className="home-lb__avatar"><AvatarImage avatarId={entry.avatar_id} /></span>
                <span className="home-lb__name">{entry.name}</span>
                <span className="home-lb__score">{entry.score}</span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="home-lb__note">
          {failed ? 'تعذّر تحميل المتصدرين.' : top ? 'لم يحلّ أحد تحدياً هذا الأسبوع بعد. كن الأول!' : 'لحظة…'}
        </p>
      )}
    </section>
  )
}

export default HomeLeaderboard
