import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { supabase } from '../../lib/supabase'
import AuthDialog from '../auth/AuthDialog'
import { useHearts } from '../hearts/HeartsContext'
import { formatCountdown, useRefillCountdown } from '../hearts/useRefillCountdown'
import { fetchProfileOverview, fetchProfileStats, fetchRecentGames, fetchWinStreaks, type WinStreaks } from './api'
import { formatDuration, formatGameDate, type DayStatus, type ProfileOverview, type RecentGame } from './overview'
import AvatarImage from '../avatars/AvatarImage'
import AvatarPicker from '../avatars/AvatarPicker'
import { useAvatars } from '../avatars/AvatarContext'
import { HeadingWithInfo } from './InfoTip'
import { CrossIcon, FlameIcon, MissedIcon, TickIcon, TrophyIcon } from './ProfileIcons'
import type { ProfileStats } from './stats'
import './profile.css'

type ProfilePageProps = {
  onBack: () => void
}

const TOP_CATEGORIES = 5

function dayIcon(status: DayStatus) {
  if (status === 'won') return <TickIcon size={22} />
  if (status === 'lost') return <CrossIcon size={22} />
  if (status === 'missed') return <MissedIcon size={22} />
  return null
}

function dayLabel(status: DayStatus): string {
  return { won: 'فزت', lost: 'خسرت', missed: 'فاتك', today: 'اليوم', before: 'قبل أول لعبة' }[status]
}

function ProfilePage({ onBack }: ProfilePageProps) {
  const { user } = useAuth()
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const { hearts, refillAt, refreshHearts } = useHearts()
  const { avatarId } = useAvatars()
  const [pickingAvatar, setPickingAvatar] = useState(false)
  const remaining = useRefillCountdown(refillAt, refreshHearts)
  const [overview, setOverview] = useState<ProfileOverview | null>(null)
  const [overviewFailed, setOverviewFailed] = useState(false)
  // The recent games are optional: if they cannot load, the section is simply not shown.
  const [recentGames, setRecentGames] = useState<RecentGame[]>([])
  const [winStreaks, setWinStreaks] = useState<WinStreaks | null>(null)
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [categoryQuery, setCategoryQuery] = useState('')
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

  const winRate = stats?.winRate ?? 0

  // The top categories by number of solved challenges (not by percentage); the full list is searchable.
  const rankedCategories = useMemo(
    () => (overview?.categories ?? []).slice().sort((a, b) => b.solved - a.solved || b.total - a.total),
    [overview],
  )
  const visibleCategories = useMemo(() => {
    if (!showAllCategories) return rankedCategories.filter((category) => category.solved > 0).slice(0, TOP_CATEGORIES)
    const query = categoryQuery.trim().toLowerCase()
    return query ? rankedCategories.filter((category) => category.name.toLowerCase().includes(query)) : rankedCategories
  }, [rankedCategories, showAllCategories, categoryQuery])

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
            <h1 className="profile-header__name" title={displayName}>{displayName}</h1>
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

        {winStreaks && (
          <section aria-label="سلسلة الفوز" className="profile-streak-block">
            <HeadingWithInfo text="عدد التحديات اللي ربحتها ورا بعض. كل ما تربح تحدي بتزيد، وإذا خسرت أو طلعت من تحدي قبل ما تخلّصه بترجع لصفر. «أفضل سلسلة» هي أعلى رقم وصلتله." title="سلسلة الفوز" />
            <div className="profile-streak">
              <div className="profile-streak__cell profile-streak__cell--win">
                <TickIcon className="profile-streak__icon" size={34} />
                <div>
                  <div className="profile-streak__value">{winStreaks.current}</div>
                  <div className="profile-streak__label">فوز متتالي</div>
                </div>
              </div>
              <div className="profile-streak__cell profile-streak__cell--best">
                <TrophyIcon className="profile-streak__icon" size={34} />
                <div>
                  <div className="profile-streak__value">{winStreaks.best}</div>
                  <div className="profile-streak__label">أفضل سلسلة</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {overview && (
          <section aria-label="السلسلة اليومية" className="profile-streak-block">
            <HeadingWithInfo text="عدد الأيام المتتالية اللي ربحت فيها تحدي واحد على الأقل (أي تحدي، مو بس التحدي اليومي). إذا فات يوم بدون ما تربح بترجع لصفر. اليوم بينتهي عند منتصف الليل بتوقيت دمشق." title="السلسلة اليومية" />
            <div className="profile-streak">
              <div className="profile-streak__cell">
                <FlameIcon className="profile-streak__icon" size={34} />
                <div>
                  <div className="profile-streak__value">{overview.currentStreak}</div>
                  <div className="profile-streak__label">أيام متتالية</div>
                </div>
              </div>
              <div className="profile-streak__cell profile-streak__cell--best">
                <TrophyIcon className="profile-streak__icon" size={34} />
                <div>
                  <div className="profile-streak__value">{overview.bestStreak}</div>
                  <div className="profile-streak__label">أفضل سلسلة</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {overview && (
          <section aria-label="سجلّ آخر ١٤ يوم" className="profile-panel">
            <HeadingWithInfo text="سجلّ أيامك الأخيرة: علامة ✓ يعني ربحت تحدي هاليوم، علامة ✕ يعني لعبت وما ربحت، والشرطة يعني ما لعبت. الإطار الأصفر هو اليوم." title="سجلّ آخر ١٤ يوم" />
            <ol className="profile-roadmap">
              {overview.roadmap.map((day) => (
                <li className={`profile-roadmap__day profile-roadmap__day--${day.status}`} key={day.date}>
                  <span className="profile-roadmap__mark">{dayIcon(day.status)}</span>
                  <span className="profile-roadmap__date">{day.dayOfMonth}</span>
                  <span className="sr-only">{dayLabel(day.status)}</span>
                </li>
              ))}
            </ol>
            <ul className="profile-legend">
              <li><TickIcon size={14} /> فزت</li>
              <li><CrossIcon size={14} /> خسرت</li>
              <li><MissedIcon size={14} /> فاتك</li>
            </ul>
          </section>
        )}

        {overview && recentGames.length > 0 && (
          <section aria-label="آخر ألعابك" className="profile-recent">
            <HeadingWithInfo text="آخر ٣ ألعاب خلّصتها، مع عدد الإجابات اللي لقيتها من أصل ١٠. الأخضر ربح والأحمر خسارة." title="آخر ألعابك" />
            <ul className="profile-recent__list">
              {recentGames.map((game, index) => (
                <li className="profile-recent__row" key={index}>
                  <div className="profile-recent__info">
                    <span className="profile-recent__title">{game.title}</span>
                    <span className="profile-recent__meta">{game.category_name} · {formatGameDate(game.date, overview.today)}</span>
                  </div>
                  <span className={`profile-recent__score profile-recent__score--${game.status}`} dir="ltr">
                    <span className="sr-only">{game.status === 'won' ? 'فزت' : 'خسرت'}: </span>
                    {game.found}/10
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="profile-streak-block">
          <HeadingWithInfo text="لعبت: كل مرة لعبت فيها تحدي (قبل ما تربحه). فزت: عدد التحديات المختلفة اللي ربحتها. خسرت: عدد مرات الخسارة. نسبة الفوز: فزت ÷ لعبت. أسرع فوز: أقل وقت خلّصت فيه تحدي. أيام لعبت: عدد الأيام اللي لعبت فيها." title="إحصائياتك" />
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
            <div className="profile-stat profile-stat--rate">
              <div className="profile-stat__value">{winRate}%</div>
              <div className="profile-stat__label">نسبة الفوز</div>
              <div className="profile-bar profile-bar--mini">
                <div className="profile-bar__track" />
                <div className="profile-bar__fill" style={{ clipPath: `inset(0 0 0 ${100 - winRate}%)` }} />
              </div>
            </div>
            {overview && (
              <>
                <div className="profile-stat">
                  <div className="profile-stat__value" dir="ltr">
                    {overview.fastestWinSeconds === null ? '--' : formatDuration(overview.fastestWinSeconds)}
                  </div>
                  <div className="profile-stat__label">أسرع فوز</div>
                </div>
                <div className="profile-stat">
                  <div className="profile-stat__value">{overview.activeDays}</div>
                  <div className="profile-stat__label">أيام لعبت</div>
                </div>
              </>
            )}
          </section>
        </div>

        {overview && overview.categories.length > 0 && (
          <section aria-label="التقدم حسب الفئة" className="profile-panel">
            <div className="profile-panel__head">
              <HeadingWithInfo text="عدد التحديات اللي حليتها من كل فئة. بنعرض أعلى ٥ فئات حسب عدد اللي حليته، والزر تحت بيعرض الباقي مع بحث. الرقم على اليسار هو مجموع اللي حليته من كل التحديات." title="التقدم حسب الفئة" />
              <span className="profile-panel__total" dir="ltr">{overview.totalSolved} / {overview.totalChallenges}</span>
            </div>
            {visibleCategories.length === 0 ? (
              <p className="profile-categories__empty">
                {showAllCategories ? 'ما في فئة بهالاسم.' : 'لسا ما حللت أي تحدي. ابدأ والتقدم رح يظهر هون.'}
              </p>
            ) : (
              <ul className="profile-categories">
                {visibleCategories.map((category) => (
                  <li key={category.id}>
                    <div className="profile-categories__row">
                      <span className="profile-categories__name">{category.name}</span>
                      <span className="profile-categories__count" dir="ltr">{category.solved} / {category.total}</span>
                    </div>
                    <div className="profile-categories__bar">
                      <div
                        className="profile-categories__fill"
                        style={{ width: `${category.total > 0 ? Math.round((category.solved / category.total) * 100) : 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {showAllCategories && (
              <input
                aria-label="ابحث عن فئة"
                className="profile-categories__search"
                onChange={(event) => setCategoryQuery(event.target.value)}
                placeholder="ابحث عن فئة…"
                type="search"
                value={categoryQuery}
              />
            )}
            {overview.categories.length > TOP_CATEGORIES && (
              <button
                aria-expanded={showAllCategories}
                className="profile-categories__toggle"
                onClick={() => { setShowAllCategories((value) => !value); setCategoryQuery('') }}
                type="button"
              >
                {showAllCategories ? '− عرض الأعلى فقط' : `+ عرض كل الفئات (${overview.categories.length})`}
              </button>
            )}
          </section>
        )}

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
      {pickingAvatar && <AvatarPicker onClose={() => setPickingAvatar(false)} />}
    </main>
  )
}

export default ProfilePage
