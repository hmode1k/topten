export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'
export type ChallengeResult = 'won' | 'lost'

export type GameCategory = {
  id: string
  name: string
}

export type GameChallenge = {
  id: string
  categoryId: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  difficultyLabel: string
  result?: ChallengeResult
  /** True for a recently added challenge (never for a daily one): shown with a green "new" tag. */
  isNew?: boolean
  /** The day (YYYY-MM-DD, Damascus time) a daily challenge belongs to. */
  dailyDate?: string
  /** True for today's daily challenge: it can be played only once, so there is no retry. */
  playOnce?: boolean
}

export const DAILY_CATEGORY_ID = 'daily'
/** A list-only category (not in the database) that shows every challenge, newest first. */
export const ALL_CATEGORY_ID = 'all'

/** Formats a daily challenge's date (YYYY-MM-DD) for display. The date has no time zone, so it is read as UTC. */
export function formatDailyDate(date: string): string {
  return new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
}

/** "5 س 20 د" style text for the time left until the next daily challenge. */
export function formatTimeUntil(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60))
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} د`
  return rest === 0 ? `${hours} س` : `${hours} س و ${rest} د`
}

export const difficultyLabels: Record<ChallengeDifficulty, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
}
