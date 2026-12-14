// What the profile page shows beyond the basic stats: streaks, the last days, and progress per category.
// The numbers come from the database function get_profile_overview (days are Damascus days).

export type OverviewRow = {
  today: string
  current_streak: number
  best_streak: number
  first_play_date: string | null
  active_days: number
  fastest_win_seconds: number | null
  total_solved: number
  total_challenges: number
  days: { date: string; wins: number; losses: number; title?: string | null }[]
  categories: { id: string; name: string; solved: number; total: number }[]
}

/**
 * won: at least one win that day. lost: played but no win. missed: nothing played. today: today, nothing yet.
 * before: before the first game. future: a day that has not come yet.
 */
export type DayStatus = 'won' | 'lost' | 'missed' | 'today' | 'before' | 'future'

export type RoadmapDay = {
  date: string
  dayOfMonth: number
  status: DayStatus
  /** The title of that day's daily challenge (only for today and past days). */
  title: string | null
}

/** Turns the day rows from the database into cells (shared by the roadmap and the calendar window). */
export function buildDays(
  days: { date: string; wins: number; losses: number; title?: string | null }[],
  today: string,
  firstPlayDate: string | null,
): RoadmapDay[] {
  return days.map((day): RoadmapDay => {
    let status: DayStatus
    if (day.wins > 0) status = 'won'
    else if (day.losses > 0) status = 'lost'
    else if (day.date === today) status = 'today'
    else if (day.date > today) status = 'future'
    else if (!firstPlayDate || day.date < firstPlayDate) status = 'before'
    else status = 'missed'
    return { date: day.date, dayOfMonth: Number(day.date.slice(8, 10)), status, title: day.title ?? null }
  })
}

export type ProfileOverview = {
  /** Today's Damascus date. */
  today: string
  currentStreak: number
  bestStreak: number
  /** True when the streak is alive but today has no win yet (so playing today keeps it going). */
  streakAtRisk: boolean
  activeDays: number
  fastestWinSeconds: number | null
  totalSolved: number
  totalChallenges: number
  roadmap: RoadmapDay[]
  categories: { id: string; name: string; solved: number; total: number }[]
}

export function buildOverview(row: OverviewRow): ProfileOverview {
  const roadmap = buildDays(row.days, row.today, row.first_play_date)
  const todayStatus = roadmap.find((day) => day.date === row.today)?.status
  return {
    today: row.today,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
    streakAtRisk: row.current_streak > 0 && todayStatus !== 'won',
    activeDays: row.active_days,
    fastestWinSeconds: row.fastest_win_seconds,
    totalSolved: row.total_solved,
    totalChallenges: row.total_challenges,
    roadmap,
    categories: row.categories,
  }
}

/** 95 seconds -> "1:35". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export type RecentGame = {
  title: string
  category_name: string
  status: 'won' | 'lost'
  /** How many of the 10 answers were found. */
  found: number
  /** Damascus date of the game, YYYY-MM-DD. */
  date: string
}

/** "اليوم", "أمس", or day/month. `today` is the Damascus date from the overview. */
export function formatGameDate(date: string, today: string): string {
  if (date === today) return 'اليوم'
  const yesterday = new Date(`${today}T00:00:00Z`)
  yesterday.setUTCDate(yesterday.getUTCDate() - 1)
  if (date === yesterday.toISOString().slice(0, 10)) return 'أمس'
  return `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}`
}
