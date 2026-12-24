import { supabase } from '../../lib/supabase'
import {
  ALL_CATEGORY_ID,
  DAILY_CATEGORY_ID,
  difficultyLabels,
  type ChallengeDifficulty,
  type ChallengeResult,
  type GameCategory,
  type GameChallenge,
} from './data'

/** How many days a challenge keeps the green "new" tag after it was added. */
const NEW_CHALLENGE_DAYS = 3

type ChallengeCatalogRow = {
  id: string
  category_id: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  daily_date: string | null
  created_at: string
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
  hints_used?: number
  hints_allowed?: number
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
  let query = supabase
    .from('challenges')
    .select('id, category_id, title, description, difficulty, daily_date, created_at')
    .eq('is_published', true)

  if (categoryId === ALL_CATEGORY_ID) {
    // Every challenge, newest first. The past daily challenges stay in their own category.
    query = query.is('daily_date', null).order('created_at', { ascending: false }).order('title', { ascending: true })
  } else {
    query = query.eq('category_id', categoryId).order('sort_order', { ascending: true }).order('title', { ascending: true })
  }
  const { data, error } = await query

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
    isNew: !row.daily_date && Date.now() - new Date(row.created_at).getTime() < NEW_CHALLENGE_DAYS * 24 * 60 * 60 * 1000,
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

const HINT_ERROR_MESSAGES: Record<string, string> = {
  'Watch an ad to get another hint.': 'شاهد إعلاناً للحصول على تلميح إضافي.',
  'Hint limit reached.': 'استخدمت كل التلميحات المتاحة في هذا التحدي.',
  'You still have a hint available.': 'لديك تلميح متاح بالفعل.',
  'Reward session is invalid or already used.': 'تم احتساب هذا الإعلان من قبل. افتح إعلاناً جديداً.',
  'Ad watch time is too short.': 'يجب مشاهدة الإعلان لمدة أطول قبل الحصول على التلميح.',
  'Reward session expired.': 'انتهت جلسة الإعلان. افتح إعلاناً جديداً.',
  'This challenge run has ended.': 'انتهت هذه المحاولة.',
  'Challenge run was not found.': 'تعذّر العثور على هذه المحاولة.',
  'There is nothing left to reveal.': 'لا توجد إجابات متبقية لكشفها.',
  'Sign in is required.': 'يجب تسجيل الدخول أولاً.',
}

/** Reveals one random answer that was not found yet (the server picks it). */
export async function revealChallengeHint(runId: string): Promise<ChallengeGuessFeedback> {
  const { data, error } = await supabase.rpc('reveal_hint', { p_run_id: runId })
  if (error) throw new Error(HINT_ERROR_MESSAGES[error.message] ?? error.message)
  return data as ChallengeGuessFeedback
}

/** Turns a finished ad into one extra hint for this run (the server checks the ad and the cap of 3). */
export async function claimHintAd(sessionId: string, runId: string): Promise<{ hints_used: number; hints_allowed: number }> {
  const { data, error } = await supabase.rpc('claim_ad_hint', { p_session_id: sessionId, p_run_id: runId })
  if (error) throw new Error(HINT_ERROR_MESSAGES[error.message] ?? error.message)
  return data as { hints_used: number; hints_allowed: number }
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

