import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import { friendlyError } from '../../lib/errors'
import AvatarImage from '../avatars/AvatarImage'
import { formatDuration } from '../profile/overview'
import { fetchPublicProfile, type PublicProfile } from './api'
import '../profile/profile.css'
import './player.css'

type PublicProfilePageProps = {
  publicId: number
  onBack: () => void
  onNavigate: (page: AppPage) => void
}

function formatJoined(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ar', { year: 'numeric', month: 'long' })
}

/** Another player's public profile (opened from the leaderboard or from a /user/<number> link). */
function PublicProfilePage({ publicId, onBack, onNavigate }: PublicProfilePageProps) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    // A shared link can be opened before any session exists: wait for it (the guest welcome window is on top).
    if (!userId) return
    let current = true
    setLoading(true)
    setNotFound(false)
    setError('')
    fetchPublicProfile(publicId)
      .then((result) => {
        if (!current) return
        setProfile(result)
        setNotFound(result === null)
        setLoading(false)
      })
      .catch((loadError: unknown) => {
        if (!current) return
        setError(friendlyError(loadError, 'تعذّر تحميل الملف الشخصي.'))
        setLoading(false)
      })
    return () => { current = false }
  }, [publicId, userId, reloadKey])

  const winRate = profile && profile.played > 0 ? Math.round((profile.solved / profile.played) * 100) : 0

  return (
    <main className="profile-page" lang="ar" dir="rtl">
      <div className="profile-page__content">
        <header className="profile-header">
          <div className="profile-avatar profile-avatar--static">
            <AvatarImage avatarId={profile?.avatar_id ?? null} />
          </div>
          <div className="profile-header__details">
            <h1 className="profile-header__name" title={profile?.name}>{profile?.name ?? ''}</h1>
            {profile && <p className="player-joined">عضو منذ {formatJoined(profile.joined_at)}</p>}
          </div>
          <button aria-label="رجوع" className="profile-back" onClick={onBack} type="button">›</button>
        </header>

        {loading && <p className="player-note">لحظة…</p>}
        {!loading && error && (
          <div className="profile-stats-error" role="alert">
            <span>{error}</span>
            <button className="text-button" onClick={() => setReloadKey((key) => key + 1)} type="button">إعادة المحاولة</button>
          </div>
        )}
        {!loading && notFound && <p className="player-note">لم نجد هذا اللاعب.</p>}

        {profile && (
          <>
            <section aria-label="ترتيب اللاعب" className="player-rank">
              <div className="player-rank__item">
                <div className="profile-stat__value">{profile.rank === null ? '--' : `#${profile.rank}`}</div>
                <div className="profile-stat__label">الترتيب العام</div>
              </div>
              <div className="player-rank__item">
                <div className="profile-stat__value">{profile.solved}</div>
                <div className="profile-stat__label">تحديات محلولة</div>
              </div>
              <div className="player-rank__item">
                <div className="profile-stat__value">{profile.solved_week}</div>
                <div className="profile-stat__label">هذا الأسبوع</div>
              </div>
            </section>

            <section aria-label="إحصائيات اللاعب" className="profile-stats">
              <div className="profile-stat">
                <div className="profile-stat__value">{profile.best_win_streak}</div>
                <div className="profile-stat__label">أفضل سلسلة فوز</div>
              </div>
              <div className="profile-stat">
                <div className="profile-stat__value">{profile.best_day_streak}</div>
                <div className="profile-stat__label">أفضل سلسلة أيام</div>
              </div>
              <div className="profile-stat">
                <div className="profile-stat__value">{profile.played}</div>
                <div className="profile-stat__label">لعب</div>
              </div>
              <div className="profile-stat profile-stat--rate">
                <div className="profile-stat__value">{winRate}%</div>
                <div className="profile-stat__label">نسبة الفوز</div>
              </div>
              <div className="profile-stat">
                <div className="profile-stat__value" dir="ltr">
                  {profile.fastest_win_seconds === null ? '--' : formatDuration(profile.fastest_win_seconds)}
                </div>
                <div className="profile-stat__label">أسرع فوز</div>
              </div>
              <div className="profile-stat">
                <div className="profile-stat__value">{profile.active_days}</div>
                <div className="profile-stat__label">أيام اللعب</div>
              </div>
            </section>
          </>
        )}
      </div>
      <BottomNavigation activePage="leaders" onNavigate={onNavigate} />
    </main>
  )
}

export default PublicProfilePage
