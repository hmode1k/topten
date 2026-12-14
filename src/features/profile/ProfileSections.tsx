import { useMemo, useState } from 'react'
import type { WinStreaks } from './api'
import { HeadingWithInfo } from './InfoTip'
import { formatDuration, formatGameDate, type ProfileOverview, type RecentGame } from './overview'
import DailyCalendarDialog from './DailyCalendarDialog'
import DayCell, { dayDescription } from './DayCell'
import { FlameIcon, TickIcon, TrophyIcon } from './ProfileIcons'
import type { ProfileStats } from './stats'

const TOP_CATEGORIES = 5

type ProfileSectionsProps = {
  stats: ProfileStats | null
  overview: ProfileOverview | null
  recentGames: RecentGame[]
  winStreaks: WinStreaks | null
  /** True on the player's own profile (wording addresses "you"); false on someone else's public profile. */
  isSelf: boolean
  /** The public number of the player being viewed (for the calendar window); omitted on the own profile. */
  publicId?: number
}

// The wording that differs between the player's own profile and a public one.
const WORDS = {
  self: {
    winStreakInfo: 'عدد التحديات التي فزت بها متتالية. تعود السلسلة إلى الصفر إذا خسرت أو خرجت من تحدٍّ قبل إنهائه. «أفضل سلسلة» هي أعلى رقم وصلت إليه.',
    dayStreakInfo: 'عدد الأيام المتتالية التي فزت فيها بتحدٍّ واحد على الأقل (أي تحدٍّ). إذا مرّ يوم دون فوز تعود إلى الصفر. ينتهي اليوم عند منتصف الليل بتوقيت دمشق.',
    roadmapInfo: 'نتيجتك في التحدي اليومي: آخر ٧ أيام، واليوم، و٦ أيام قادمة. الإطار الأصفر هو اليوم. مرّر المؤشر فوق يوم أو اضغط عليه لرؤية عنوان تحدّيه. زر «عرض التقويم الكامل» يفتح الأشهر السابقة.',
    recentTitle: 'آخر ألعابك',
    recentInfo: 'آخر ٣ ألعاب لعبتها.',
    statsTitle: 'إحصائياتك',
    played: 'لعبت',
    won: 'فزت',
    lost: 'خسرت',
    days: 'أيام لعبت',
    dayWon: 'فزت',
    dayLost: 'خسرت',
    dayMissed: 'لم تلعب',
    categoryEmpty: 'لم تحل أي تحدٍّ بعد. ابدأ اللعب وسيظهر تقدمك هنا.',
  },
  other: {
    winStreakInfo: 'عدد التحديات التي فاز بها اللاعب متتالية. تعود السلسلة إلى الصفر عند الخسارة أو الخروج من تحدٍّ قبل إنهائه. «أفضل سلسلة» هي أعلى رقم وصل إليه.',
    dayStreakInfo: 'عدد الأيام المتتالية التي فاز فيها اللاعب بتحدٍّ واحد على الأقل (أي تحدٍّ). إذا مرّ يوم دون فوز تعود إلى الصفر. ينتهي اليوم عند منتصف الليل بتوقيت دمشق.',
    roadmapInfo: 'نتيجة اللاعب في التحدي اليومي: آخر ٧ أيام، واليوم، و٦ أيام قادمة. الإطار الأصفر هو اليوم. مرّر المؤشر فوق يوم أو اضغط عليه لرؤية عنوان تحدّيه. زر «عرض التقويم الكامل» يفتح الأشهر السابقة.',
    recentTitle: 'آخر الألعاب',
    recentInfo: 'آخر ٣ ألعاب لعبها اللاعب.',
    statsTitle: 'الإحصائيات',
    played: 'لعب',
    won: 'فاز',
    lost: 'خسر',
    days: 'أيام اللعب',
    dayWon: 'فاز',
    dayLost: 'خسر',
    dayMissed: 'لم يلعب',
    categoryEmpty: 'لم يحل أي تحدٍّ بعد.',
  },
} as const

/** Streaks, the daily roadmap, last games, stats and category progress: shared by the own and the public profile. */
function ProfileSections({ stats, overview, recentGames, winStreaks, isSelf, publicId }: ProfileSectionsProps) {
  const words = isSelf ? WORDS.self : WORDS.other
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [categoryQuery, setCategoryQuery] = useState('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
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

  return (
    <>
      {winStreaks && (
        <section aria-label="سلسلة الفوز" className="profile-streak-block">
          <HeadingWithInfo text={words.winStreakInfo} title="سلسلة الفوز" />
          <div className="profile-streak">
            <div className="profile-streak__cell profile-streak__cell--win">
              <TickIcon className="profile-streak__icon" size={34} />
              <div>
                <div className="profile-streak__value">{winStreaks.current}</div>
                <div className="profile-streak__label">فوز متتالٍ</div>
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
          <HeadingWithInfo text={words.dayStreakInfo} title="السلسلة اليومية" />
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
        <section aria-label="التحدي اليومي · ١٤ يوماً" className="profile-panel">
          <HeadingWithInfo text={words.roadmapInfo} title="التحدي اليومي · ١٤ يوماً" />
          <ol className="profile-roadmap">
            {overview.roadmap.map((day) => (
              <DayCell
                day={day}
                key={day.date}
                labels={{ won: words.dayWon, lost: words.dayLost, missed: words.dayMissed }}
                onSelect={setSelectedDate}
                selected={selectedDate === day.date}
              />
            ))}
          </ol>
          <p className="profile-roadmap__caption" role="status">
            {overview.roadmap.find((day) => day.date === selectedDate)
              ? dayDescription(overview.roadmap.find((day) => day.date === selectedDate)!)
              : 'اضغط على يوم لرؤية عنوان تحدّيه.'}
          </p>
          <button className="profile-roadmap__expand" onClick={() => setCalendarOpen(true)} type="button">
            عرض التقويم الكامل
          </button>
        </section>
      )}

      {overview && recentGames.length > 0 && (
        <section aria-label={words.recentTitle} className="profile-recent">
          <HeadingWithInfo text={words.recentInfo} title={words.recentTitle} />
          <ul className="profile-recent__list">
            {recentGames.map((game, index) => (
              <li className="profile-recent__row" key={index}>
                <div className="profile-recent__info">
                  <span className="profile-recent__title">{game.title}</span>
                  <span className="profile-recent__meta">{game.category_name} · {formatGameDate(game.date, overview.today)}</span>
                </div>
                <span className={`profile-recent__score profile-recent__score--${game.status}`} dir="ltr">
                  <span className="sr-only">{game.status === 'won' ? words.dayWon : words.dayLost}: </span>
                  {game.found}/10
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="profile-streak-block">
        <h2 className="profile-panel__title">{words.statsTitle}</h2>
        <section aria-label={words.statsTitle} className="profile-stats">
          <div className="profile-stat">
            <div className="profile-stat__value">{stats?.played ?? 0}</div>
            <div className="profile-stat__label">{words.played}</div>
          </div>
          <div className="profile-stat profile-stat--won">
            <div className="profile-stat__value">{stats?.won ?? 0}</div>
            <div className="profile-stat__label">{words.won}</div>
          </div>
          <div className="profile-stat profile-stat--lost">
            <div className="profile-stat__value">{stats?.lost ?? 0}</div>
            <div className="profile-stat__label">{words.lost}</div>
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
                <div className="profile-stat__label">{words.days}</div>
              </div>
            </>
          )}
        </section>
      </div>

      {overview && overview.categories.length > 0 && (
        <section aria-label="التقدم حسب الفئة" className="profile-panel">
          <div className="profile-panel__head">
            <HeadingWithInfo text="عدد التحديات المحلولة من كل فئة مختلفة." title="التقدم حسب الفئة" />
            <span className="profile-panel__total" dir="ltr">{overview.totalSolved} / {overview.totalChallenges}</span>
          </div>
          {visibleCategories.length === 0 ? (
            <p className="profile-categories__empty">
              {showAllCategories ? 'لا توجد فئة بهذا الاسم.' : words.categoryEmpty}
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
      {calendarOpen && overview && (
        <DailyCalendarDialog onClose={() => setCalendarOpen(false)} publicId={isSelf ? null : publicId ?? null} today={overview.today} />
      )}
    </>
  )
}

export default ProfileSections
