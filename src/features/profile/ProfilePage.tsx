import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import AuthDialog from '../auth/AuthDialog'
import { useHearts } from '../hearts/HeartsContext'
import { fetchProfileStats } from './api'
import type { ProfileStats } from './stats'
import './profile.css'

type ProfilePageProps = {
  onBack: () => void
}

function ProfilePage({ onBack }: ProfilePageProps) {
  const { user } = useAuth()
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const { hearts } = useHearts()
  const [showAuth, setShowAuth] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [statsFailed, setStatsFailed] = useState(false)
  const [statsReload, setStatsReload] = useState(0)
  const userId = user?.id
  const isGuest = !user || user.is_anonymous === true

  useEffect(() => {
    let current = true
    setStats(null)
    setStatsFailed(false)
    if (!userId) return () => { current = false }

    fetchProfileStats()
      .then((value) => { if (current) setStats(value) })
      .catch((error: unknown) => {
        console.error('Could not load profile stats:', error)
        if (current) setStatsFailed(true)
      })

    return () => { current = false }
  }, [userId, statsReload])

  const metadataName = user?.user_metadata?.display_name
  const displayName = isGuest
    ? 'ضيف'
    : typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim().slice(0, 30)
      : user?.email?.split('@')[0] || 'لاعب'
  const email = !isGuest ? user?.email : undefined

  const winRate = stats?.winRate ?? 0

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Could not sign out:', error.message)
      setSigningOut(false)
    }
  }

  return (
    <main className="profile-page" lang="ar" dir="rtl">
      <div className="profile-page__content">
        <header className="profile-header">
          <div aria-hidden="true" className="profile-avatar">؟</div>
          <div className="profile-header__details">
            <h1 className="profile-header__name" title={displayName}>{displayName}</h1>
            {email && <p className="profile-header__email" dir="ltr">{email}</p>}
            {hearts !== null && (
              <img
                alt={`${hearts} من 3 قلوب`}
                className="profile-header__hearts"
                src={`/assets/hearts-${hearts}.png`}
              />
            )}
          </div>
          <button aria-label="رجوع" className="profile-back" onClick={onBack} type="button">
            ›
          </button>
        </header>

        {statsFailed && (
          <div className="profile-stats-error" role="alert">
            <span>تعذّر تحميل إحصائياتك.</span>
            <button className="text-button" onClick={() => setStatsReload((key) => key + 1)} type="button">إعادة المحاولة</button>
          </div>
        )}
        <section aria-label="إحصائياتك" className="profile-stats">
          <div className="profile-stat">
            <div className="profile-stat__value">{stats?.played ?? 0}</div>
            <div className="profile-stat__label">لعبت</div>
          </div>
          <div className="profile-stat profile-stat--won">
            <div className="profile-stat__value">{stats?.won ?? 0}</div>
            <div className="profile-stat__label">فزت</div>
          </div>
          <div className="profile-stat profile-stat--lost">
            <div className="profile-stat__value">{stats?.lost ?? 0}</div>
            <div className="profile-stat__label">خسرت</div>
          </div>
        </section>

        <section aria-label="نسبة الفوز" className="profile-panel">
          <div className="profile-rate">
            <h2>نسبة الفوز</h2>
            <div className="profile-rate__value">{winRate}%</div>
          </div>
          <div className="profile-bar">
            <div className="profile-bar__track" />
            <div className="profile-bar__fill" style={{ clipPath: `inset(0 0 0 ${100 - winRate}%)` }} />
          </div>
        </section>

        <section aria-label="آخر الألعاب" className="profile-recent">
          <h2>آخر الألعاب</h2>
          {[0, 1, 2].map((slot) => (
            <div className="profile-recent__row" key={slot}>
              <span>--</span>
              <span dir="ltr">-/10</span>
            </div>
          ))}
        </section>

        <section aria-label="الحساب" className="profile-account">
          {isGuest ? (
            <>
              <div className="profile-notice">
                <svg aria-hidden="true" height="26" shapeRendering="crispEdges" viewBox="0 0 8 8" width="26">
                  <rect fill="#9b7bf0" height="8" width="8" x="0" y="0" />
                  <rect fill="#efe8ff" height="3" width="4" x="2" y="0" />
                  <rect fill="#9b7bf0" height="1" width="1" x="4" y="1" />
                  <rect fill="#2b1760" height="3" width="6" x="1" y="5" />
                </svg>
                <div>
                  <p className="profile-notice__title">تقدمك مش محفوظ!</p>
                  <p className="profile-notice__body">سجّل دخولك أو أنشئ حساب عشان تحفظ إحصائياتك وتكمّل من أي جهاز.</p>
                </div>
              </div>
              <button className="pixel-button pixel-button--play profile-cta" onClick={() => setShowAuth(true)} type="button">
                تسجيل الدخول / حساب جديد
              </button>
            </>
          ) : (
            <button
              className="pixel-button profile-cta profile-cta--logout"
              disabled={signingOut}
              onClick={handleSignOut}
              type="button"
            >
              تسجيل الخروج
            </button>
          )}
        </section>
      </div>
      {showAuth && isGuest && user && <AuthDialog initialView="form" onClose={() => setShowAuth(false)} user={user} />}
    </main>
  )
}

export default ProfilePage
