import { supabase } from '../../lib/supabase'
import { difficultyLabels, type ChallengeDifficulty, type GameCategory, type GameChallenge } from './data'

type ChallengeCatalogRow = {
  id: string
  category_id: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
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
    .select('id, category_id, title, description, difficulty')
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
  }))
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

export async function startChallengeRun(challengeId: string, requestId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_challenge_run', {
    p_challenge_id: challengeId,
    p_client_request_id: requestId,
  })
  if (error) throw new Error(error.message)
  if (!data) throw new Error('خلصت قلوبك. انتظر تجددها قبل بدء تحدٍّ جديد.')
  return data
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

