import { supabase } from '../lib/supabase'

export type Difficulty = 'easy' | 'medium' | 'hard'
export type AnswerItem = { label: string; aliases: string[] }

export type AdminSuggestion = {
  id: string
  kind: 'challenge' | 'category'
  title: string
  description: string
  difficulty: Difficulty | null
  category_id: string | null
  new_category_name: string | null
  category_name: string | null
  author_name: string | null
  score: number
  status: string
  review_note: string | null
  created_at: string
  answers: AnswerItem[]
}

export type AdminCategory = {
  id: string
  name: string
  sort_order: number
  is_published: boolean
  challenge_count: number
}

export type AdminChallengeRow = {
  id: string
  category_id: string
  category_name: string
  title: string
  description: string
  difficulty: Difficulty
  is_published: boolean
  daily_date: string | null
  suggested_by: string | null
  answer_count: number
}

export type AdminChallenge = {
  id: string
  category_id: string
  title: string
  description: string
  difficulty: Difficulty
  is_published: boolean
  daily_date: string | null
  answers: AnswerItem[]
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const checkIsAdmin = () => call<boolean>('is_admin')

export const listSuggestions = (status: string) =>
  call<AdminSuggestion[]>('admin_list_suggestions', { p_status: status })

export const updateSuggestion = (s: {
  id: string; title: string; description: string; categoryId: string | null
  newCategoryName: string | null; difficulty: Difficulty; answers: AnswerItem[]
}) =>
  call<void>('admin_update_suggestion', {
    p_id: s.id, p_title: s.title, p_description: s.description, p_category_id: s.categoryId,
    p_new_category_name: s.newCategoryName, p_difficulty: s.difficulty, p_answers: s.answers,
  })

export const approveSuggestion = (id: string) => call<string>('admin_approve_suggestion', { p_id: id })
export const rejectSuggestion = (id: string, note: string) =>
  call<void>('admin_reject_suggestion', { p_id: id, p_note: note || null })

export const listCategories = () => call<AdminCategory[]>('admin_list_categories')
export const saveCategory = (c: { id: string | null; name: string; sortOrder: number | null; isPublished: boolean }) =>
  call<string>('admin_save_category', { p_id: c.id, p_name: c.name, p_sort_order: c.sortOrder, p_is_published: c.isPublished })
export const deleteCategory = (id: string) => call<void>('admin_delete_category', { p_id: id })

export const listChallenges = (categoryId: string | null) =>
  call<AdminChallengeRow[]>('admin_list_challenges', { p_category_id: categoryId })
export const getChallenge = (id: string) => call<AdminChallenge>('admin_get_challenge', { p_id: id })
export const saveChallenge = (c: {
  id: string | null; categoryId: string; title: string; description: string; difficulty: Difficulty
  isPublished: boolean; dailyDate: string | null; answers: AnswerItem[]
}) =>
  call<string>('admin_save_challenge', {
    p_id: c.id, p_category_id: c.categoryId, p_title: c.title, p_description: c.description,
    p_difficulty: c.difficulty, p_is_published: c.isPublished, p_daily_date: c.dailyDate, p_answers: c.answers,
  })
export const setChallengePublished = (id: string, published: boolean) =>
  call<void>('admin_set_challenge_published', { p_id: id, p_published: published })
export const deleteChallenge = (id: string) => call<void>('admin_delete_challenge', { p_id: id })

export type AdminDaily = {
  id: string
  title: string
  difficulty: Difficulty
  is_published: boolean
  daily_date: string
  answer_count: number
}

export const listDailies = () => call<{ today: string; items: AdminDaily[] }>('admin_list_dailies')
export const scheduleDailies = (start: string, ids: string[]) =>
  call<string>('admin_schedule_dailies', { p_start: start, p_ids: ids })
export const unscheduleDaily = (id: string, categoryId: string) =>
  call<void>('admin_unschedule_daily', { p_id: id, p_category_id: categoryId })

// Turns database errors into short Arabic messages where we know them.
export function friendlyError(message: string): string {
  if (message.includes('challenges_daily_date_idx')) return 'هذا اليوم محجوز لتحدٍّ آخر.'
  return message
}

export type AdminUser = {
  id: string
  email: string | null
  display_name: string | null
  is_anonymous: boolean
  /** Comma separated sign-in methods, for example "email" or "google"; empty for guests. */
  providers: string
  created_at: string
  last_seen: string | null
  banned: boolean
  is_admin: boolean
  games_played: number
  wins: number
}

export type UserFilter = 'all' | 'guest' | 'email' | 'google' | 'banned'

export const listUsers = (search: string, filter: UserFilter, offset: number, limit = 25) =>
  call<{ total: number; users: AdminUser[] }>('admin_list_users', {
    p_search: search || null, p_filter: filter, p_limit: limit, p_offset: offset,
  })
export const setUserName = (id: string, name: string) => call<void>('admin_set_user_name', { p_user_id: id, p_name: name })
export const setUserBanned = (id: string, banned: boolean) => call<void>('admin_set_user_banned', { p_user_id: id, p_banned: banned })
export const resetUserHearts = (id: string) => call<void>('admin_reset_user_hearts', { p_user_id: id })
export const deleteUser = (id: string) => call<void>('admin_delete_user', { p_user_id: id })

export type AdminReport = {
  id: string
  kind: 'wrong_answer' | 'bug' | 'account' | 'other'
  title: string
  message: string
  contact_email: string | null
  screenshot_path: string | null
  page: string | null
  user_agent: string | null
  author_name: string | null
  is_guest: boolean
  user_id: string | null
  status: 'new' | 'done'
  created_at: string
}

export const listReports = (status: string) => call<AdminReport[]>('admin_list_reports', { p_status: status })
export const setReportStatus = (id: string, status: 'new' | 'done') =>
  call<void>('admin_set_report_status', { p_id: id, p_status: status })

/** A temporary link (10 minutes) to a report's screenshot. Only admins are allowed to create it. */
export async function reportScreenshotUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('report-screenshots').createSignedUrl(path, 600)
  if (error || !data) throw new Error(error?.message ?? 'تعذّر فتح الصورة.')
  return data.signedUrl
}

/** An AI failure with the full technical detail the function sent back (admin only). */
export class AiError extends Error {
  detail: string
  constructor(message: string, detail: string) {
    super(message)
    this.detail = detail
  }
}

/** Asks the admin-only edge function for alternative spellings of one answer (the AI key stays on the server). */
export async function suggestAliases(answer: string): Promise<string[]> {
  const { data, error } = await supabase.functions.invoke('suggest-aliases', { body: { answer } })
  if (error) {
    // A non-2xx reply carries the function's own message and detail in the response body.
    const response = (error as { context?: Response }).context
    const body = response ? await response.json().catch(() => null) as { error?: string; detail?: string } | null : null
    throw new AiError(
      body?.error || 'تعذر الاتصال بالذكاء الاصطناعي.',
      body?.detail || String((error as Error).message || error),
    )
  }
  const aliases = (data as { aliases?: unknown } | null)?.aliases
  return Array.isArray(aliases) ? aliases.filter((a): a is string => typeof a === 'string') : []
}
