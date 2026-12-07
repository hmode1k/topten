import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import AuthDialog from '../auth/AuthDialog'
import { useHearts } from '../hearts/HeartsContext'
import { formatCountdown, useRefillCountdown } from '../hearts/useRefillCountdown'
import type { ProfileOverview, RecentGame } from './overview'
import { fetchProfileOverview, fetchProfileStats, fetchRecentGames, fetchWinStreaks, type WinStreaks } from './api'

import AvatarImage from '../avatars/AvatarImage'
import AvatarPicker from '../avatars/AvatarPicker'
import { useAvatars } from '../avatars/AvatarContext'
import NameDialog from './NameDialog'
import ProfileSections from './ProfileSections'
import type { ProfileStats } from './stats'
import './profile.css'

type ProfilePageProps = {
  onBack: () => void
}

function ProfilePage({ onBack }: ProfilePageProps) {
  const { user } = useAuth()
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const { hearts, refillAt, refreshHearts } = useHearts()
  const { avatarId } = useAvatars()
  const [pickingAvatar, setPickingAvatar] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const remaining = useRefillCountdown(refillAt, refreshHearts)
  const [overview, setOverview] = useState<ProfileOverview | null>(null)
  const [overviewFailed, setOverviewFailed] = useState(false)
  // The recent games are optional: if they cannot load, the section is simply not shown.
  const [recentGames, setRecentGames] = useState<RecentGame[]>([])
  const [winStreaks, setWinStreaks] = useState<WinStreaks | null>(null)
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

    setOverview(null)
    setOverviewFailed(false)
    setRecentGames([])
    setWinStreaks(null)
    fetchWinStreaks()
      .then((value) => { if (current) setWinStreaks(value) })
      .catch((error: unknown) => console.error('Could not load win streaks:', error))
    fetchRecentGames()
      .then((value) => { if (current) setRecentGames(value) })
      .catch((error: unknown) => console.error('Could not load recent games:', error))
    fetchProfileOverview()
      .then((value) => { if (current) setOverview(value) })
      .catch((error: unknown) => {
        console.error('Could not load profile overview:', error)
        if (current) setOverviewFailed(true)
      })

    return () => { current = false }
  }, [userId, statsReload])

  const metadataName = user?.user_metadata?.display_name
  const displayName = isGuest
    ? 'ضيف'
    : typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim().slice(0, 30)
      : user?.email?.split('@')[0] || 'لاعب'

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
          <button
            aria-label="تغيير الصورة"
            className="profile-avatar"
            onClick={() => setPickingAvatar(true)}
            type="button"
          >
            <AvatarImage avatarId={avatarId} />
            <span aria-hidden="true" className="profile-avatar__edit">✎</span>
          </button>
          <div className="profile-header__details">
            <div className="profile-header__namerow">
              <h1 className="profile-header__name" title={displayName}>{displayName}</h1>
              {!isGuest && (
                <button
                  aria-label="تغيير الاسم"
                  className="profile-header__rename"
                  onClick={() => setRenaming(true)}
                  type="button"
                >
                  ✎
                </button>
              )}
            </div>
            {hearts !== null && (
              <div className="profile-header__meter">
                <img
                  alt={`${hearts} من 3 قلوب`}
                  className="profile-header__hearts"
                  src={`/assets/hearts-${hearts}.png`}
                />
                {remaining !== null && (
                  <span className="home-player-status__timer" dir="ltr" title="الوقت المتبقي للقلب التالي">
                    <span className="sr-only">الوقت المتبقي للقلب التالي: </span>
                    <span aria-hidden="true" className="home-player-status__clock" />
                    {formatCountdown(remaining)}
                  </span>
                )}
              </div>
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
        {overviewFailed && (
          <div className="profile-stats-error" role="alert">
            <span>تعذّر تحميل السلسلة والتقدم.</span>
            <button className="text-button" onClick={() => setStatsReload((key) => key + 1)} type="button">إعادة المحاولة</button>
          </div>
        )}

        <ProfileSections isSelf overview={overview} recentGames={recentGames} stats={stats} winStreaks={winStreaks} />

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
                  <p className="profile-notice__title">تقدمك غير محفوظ!</p>
                  <p className="profile-notice__body">سجّل الدخول أو أنشئ حساباً لتحفظ إحصائياتك وتكمل من أي جهاز.</p>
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
      {pickingAvatar && <AvatarPicker onClose={() => setPickingAvatar(false)} />}
      {renaming && <NameDialog currentName={typeof metadataName === 'string' ? metadataName.trim() : ''} onClose={() => setRenaming(false)} />}
    </main>
  )
}

export default ProfilePage
