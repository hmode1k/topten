import { supabase } from '../../lib/supabase'
import {
  DAILY_CATEGORY_ID,
  difficultyLabels,
  type ChallengeDifficulty,
  type ChallengeResult,
  type GameCategory,
  type GameChallenge,
} from './data'

type ChallengeCatalogRow = {
  id: string
  category_id: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  daily_date: string | null
}

type TodayChallengeResponse = {
  challenge: {
    id: string
    title: string
    description: string
    difficulty: ChallengeDifficulty
    daily_date: string
  } | null
  result: ChallengeResult | null
  seconds_until_next: number
}

export type TodayChallenge = {
  /** Today's daily challenge, or null when none is scheduled for today. */
  challenge: GameChallenge | null
  /** The player's result for it, or null if they have not played it yet. */
  result: ChallengeResult | null
  secondsUntilNext: number
}

const START_ERROR_MESSAGES: Record<string, string> = {
  "Today's challenge can only be played once.": 'تحدي اليوم يُلعب مرة واحدة فقط. التحدي الجديد غداً.',
}

export type ChallengeGuessFeedback = {
  correct: boolean
  slot?: number
  answer?: string
  strikes: number
  won: boolean
  lost: boolean
  duplicate?: boolean
}

type ChallengeProgressRow = {
  challenge_id: string
  games_played: number
  wins: number
  losses: number
  has_won: boolean
}

export async function fetchPublishedCategories(): Promise<GameCategory[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function fetchPublishedChallenges(categoryId: string): Promise<GameChallenge[]> {
  const { data, error } = await supabase
    .from('challenges')
    .select('id, category_id, title, description, difficulty, daily_date')
    .eq('category_id', categoryId)
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('title', { ascending: true })

  if (error) throw new Error(error.message)
  const rows = (data ?? []) as ChallengeCatalogRow[]
  return rows.map((row) => ({
    id: row.id,
    categoryId: row.category_id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    difficultyLabel: difficultyLabels[row.difficulty],
    dailyDate: row.daily_date ?? undefined,
  }))
}

export async function fetchTodayChallenge(): Promise<TodayChallenge> {
  const { data, error } = await supabase.rpc('get_today_challenge')
  if (error) throw new Error(error.message)

  const today = data as TodayChallengeResponse
  const row = today.challenge
  return {
    challenge: row
      ? {
          id: row.id,
          categoryId: DAILY_CATEGORY_ID,
          title: row.title,
          description: row.description,
          difficulty: row.difficulty,
          difficultyLabel: difficultyLabels[row.difficulty],
          dailyDate: row.daily_date,
          playOnce: true,
        }
      : null,
    result: today.result,
    secondsUntilNext: today.seconds_until_next,
  }
}

export async function checkChallengeGuess(
  runId: string,
  guess: string,
): Promise<ChallengeGuessFeedback> {
  const { data, error } = await supabase.rpc('check_challenge_guess', {
    p_run_id: runId,
    p_guess: guess,
  })

  if (error) throw new Error(error.message)
  return data as ChallengeGuessFeedback
}

/** Reveals one random answer that was not found yet (the server picks it). */
export async function revealChallengeHint(runId: string): Promise<ChallengeGuessFeedback> {
  const { data, error } = await supabase.rpc('reveal_hint', { p_run_id: runId })
  if (error) throw new Error(error.message)
  return data as ChallengeGuessFeedback
}

export async function startChallengeRun(challengeId: string, requestId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('start_challenge_run', {
    p_challenge_id: challengeId,
    p_client_request_id: requestId,
  })
  if (error) throw new Error(START_ERROR_MESSAGES[error.message] ?? error.message)
  return data as string | null
}

export async function fetchChallengeProgress(): Promise<Record<string, 'won' | 'lost'>> {
  const { data, error } = await supabase
    .from('challenge_progress')
    .select('challenge_id, games_played, wins, losses, has_won')

  if (error) throw new Error(error.message)

  const progress: Record<string, 'won' | 'lost'> = {}
  for (const row of (data ?? []) as ChallengeProgressRow[]) {
    if (row.has_won) progress[row.challenge_id] = 'won'
    else if (row.losses > 0) progress[row.challenge_id] = 'lost'
  }
  return progress
}

