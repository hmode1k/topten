import { supabase } from '../../lib/supabase'
import type { ChallengeDifficulty } from '../games/data'

export type SuggestionKind = 'challenge' | 'category'
export type SuggestionSort = 'top' | 'new'
export type VoteValue = -1 | 0 | 1

export type Suggestion = {
  id: string
  kind: SuggestionKind
  title: string
  description: string
  categoryId: string | null
  categoryName: string | null
  /** Only for challenges. */
  difficulty: ChallengeDifficulty | null
  /** Who suggested it; null when there is no name to show. */
  authorName: string | null
  score: number
  myVote: VoteValue
  isMine: boolean
  createdAt: string
}

type SuggestionRow = {
  id: string
  kind: SuggestionKind
  title: string
  description: string
  category_id: string | null
  category_name: string | null
  difficulty: ChallengeDifficulty | null
  author_name: string | null
  score: number
  my_vote: number
  is_mine: boolean
  created_at: string
}

export const SUGGESTIONS_PAGE_SIZE = 20

// The database speaks English; the player sees these.
const ERROR_MESSAGES: Record<string, string> = {
  'An account is required to suggest.': 'تحتاج إلى حساب لتقترح.',
  'Daily suggestion limit reached.': 'وصلت للحد اليومي من الاقتراحات (5). جرّب غداً.',
  'You already suggested this.': 'لقد اقترحت هذا العنوان من قبل.',
  'That category was already suggested.': 'هذه الفئة مقترحة من قبل. اخترها من القائمة عند اقتراح تحدٍّ.',
  'That category already exists.': 'هذه الفئة موجودة أصلاً. اخترها من القائمة.',
  'Choose a category or suggest a new one.': 'اختر فئة أو اقترح فئة جديدة.',
  'Invalid difficulty.': 'اختر مستوى الصعوبة.',
  'Unknown category.': 'هذه الفئة غير موجودة. اختر فئة أخرى.',
  'The headline must be 1 to 100 characters.': 'يجب أن يتراوح العنوان بين 1 و100 حرف.',
  'The description is too long.': 'الوصف طويل (الحد 300 حرف).',
  'The category name is too long.': 'اسم الفئة طويل (الحد 60 حرف).',
  'An answer is too long.': 'إحدى الإجابات طويلة (الحد 60 حرف).',
  'At most 10 answers.': 'الحد الأقصى 10 إجابات.',
  'An alias is too long.': 'أحد البدائل طويل (الحد 60 حرف).',
  'Too many aliases for one answer.': 'بدائل كثيرة لإجابة واحدة (الحد 20).',
  'You cannot vote on your own suggestion.': 'لا يمكنك التصويت على اقتراحك.',
  'This suggestion is no longer available.': 'لم يعد هذا الاقتراح موجوداً.',
}

/** Turns a database error into a message the player can read (Arabic text passes through friendlyError). */
function toError(error: { message: string }): Error {
  const arabic = ERROR_MESSAGES[error.message]
  return arabic ? new Error(arabic) : new Error(error.message)
}

function toVote(value: number): VoteValue {
  return value > 0 ? 1 : value < 0 ? -1 : 0
}

export async function fetchSuggestions(options: {
  kind: SuggestionKind
  categoryId: string | null
  sort: SuggestionSort
  offset: number
  /** How many to return (default one page, at most 50). */
  limit?: number
}): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc('list_suggestions', {
    p_kind: options.kind,
    p_category_id: options.categoryId,
    p_sort: options.sort,
    p_limit: options.limit ?? SUGGESTIONS_PAGE_SIZE,
    p_offset: options.offset,
  })
  if (error) throw toError(error)
  return ((data ?? []) as SuggestionRow[]).map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    categoryId: row.category_id,
    categoryName: row.category_name,
    difficulty: row.difficulty,
    authorName: row.author_name,
    score: row.score,
    myVote: toVote(row.my_vote),
    isMine: row.is_mine,
    createdAt: row.created_at,
  }))
}

export type NewSuggestion = {
  kind: SuggestionKind
  title: string
  description: string
  /** An existing category (challenges only). */
  categoryId: string | null
  /** A proposed new category (challenges only); used when categoryId is null. */
  newCategoryName: string | null
  /** Each answer with the other spellings that should count (can be empty). */
  answers: { label: string; aliases: string[] }[]
  /** Challenges only. */
  difficulty: ChallengeDifficulty
}

export async function createSuggestion(input: NewSuggestion): Promise<void> {
  const { error } = await supabase.rpc('create_suggestion', {
    p_kind: input.kind,
    p_title: input.title,
    p_description: input.description,
    p_category_id: input.categoryId,
    p_new_category_name: input.newCategoryName,
    p_answers: input.answers,
    p_difficulty: input.difficulty,
  })
  if (error) throw toError(error)
}

/** Sets or removes the player's vote and returns the suggestion's new score. */
export async function voteOnSuggestion(suggestionId: string, value: VoteValue): Promise<number> {
  const { data, error } = await supabase.rpc('vote_on_suggestion', {
    p_suggestion_id: suggestionId,
    p_value: value,
  })
  if (error) throw toError(error)
  return data as number
}
