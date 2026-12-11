import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import { friendlyError } from '../../lib/errors'
import AuthDialog from '../auth/AuthDialog'
import { fetchPublishedCategories } from '../games/catalog'
import { DAILY_CATEGORY_ID, type GameCategory } from '../games/data'
import GamesHeader from '../games/components/GamesHeader'
import {
  fetchSuggestions,
  SUGGESTIONS_PAGE_SIZE,
  voteOnSuggestion,
  type Suggestion,
  type SuggestionKind,
  type SuggestionSort,
  type VoteValue,
} from './api'
import CategoryFilterDialog from './CategoryFilterDialog'
import GuestNeedsAccountDialog from './GuestNeedsAccountDialog'
import SuggestForm from './SuggestForm'
import SuggestionCard from './SuggestionCard'
import '../games/games.css'
import './suggestions.css'

const VISIBLE_CATEGORIES = 3

type SuggestionsPageProps = {
  onNavigate: (page: AppPage) => void
}

function SuggestionsPage({ onNavigate }: SuggestionsPageProps) {
  const { user } = useAuth()
  const isGuest = !user || user.is_anonymous === true

  const [kind, setKind] = useState<SuggestionKind>('challenge')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [sort, setSort] = useState<SuggestionSort>('top')
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [votingIds, setVotingIds] = useState<string[]>([])
  const [voteError, setVoteError] = useState('')
  const [categories, setCategories] = useState<GameCategory[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showGuestDialog, setShowGuestDialog] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [showCategoryList, setShowCategoryList] = useState(false)

  // The "daily" category only holds scheduled daily challenges, so nobody suggests into it.
  useEffect(() => {
    let current = true
    fetchPublishedCategories()
      .then((list) => { if (current) setCategories(list.filter((category) => category.id !== DAILY_CATEGORY_ID)) })
      .catch((loadError: unknown) => console.error('Could not load categories for suggestions:', loadError))
    return () => { current = false }
  }, [])

  useEffect(() => {
    let current = true
    setLoading(true)
    setError('')
    setVoteError('')
    fetchSuggestions({ kind, categoryId: kind === 'challenge' ? categoryId : null, sort, offset: 0 })
      .then((list) => {
        if (!current) return
        setItems(list)
        setHasMore(list.length === SUGGESTIONS_PAGE_SIZE)
        setLoading(false)
      })
      .catch((loadError: unknown) => {
        if (!current) return
        setError(friendlyError(loadError, 'تعذّر تحميل الاقتراحات.'))
        setLoading(false)
      })
    return () => { current = false }
  }, [kind, categoryId, sort, reloadKey])

  async function loadMore() {
    setLoadingMore(true)
    try {
      const more = await fetchSuggestions({
        kind,
        categoryId: kind === 'challenge' ? categoryId : null,
        sort,
        offset: items.length,
      })
      setItems((list) => [...list, ...more.filter((item) => !list.some((existing) => existing.id === item.id))])
      setHasMore(more.length === SUGGESTIONS_PAGE_SIZE)
    } catch (loadError) {
      setVoteError(friendlyError(loadError, 'تعذّر تحميل المزيد.'))
    }
    setLoadingMore(false)
  }

  const patchItem = useCallback((id: string, changes: Partial<Suggestion>) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  }, [])

  async function handleVote(suggestion: Suggestion, direction: 1 | -1) {
    const next: VoteValue = suggestion.myVote === direction ? 0 : direction
    setVoteError('')
    setVotingIds((ids) => [...ids, suggestion.id])
    // Show the change at once; it is corrected below if the server disagrees.
    patchItem(suggestion.id, { myVote: next, score: suggestion.score + next - suggestion.myVote })
    try {
      const score = await voteOnSuggestion(suggestion.id, next)
      patchItem(suggestion.id, { score })
    } catch (voteFailure) {
      patchItem(suggestion.id, { myVote: suggestion.myVote, score: suggestion.score })
      setVoteError(friendlyError(voteFailure, 'تعذّر تسجيل صوتك. جرّب مرة أخرى.'))
    }
    setVotingIds((ids) => ids.filter((id) => id !== suggestion.id))
  }

  function handleSuggestClick() {
    if (isGuest) setShowGuestDialog(true)
    else setShowForm(true)
  }

  // A few categories are shown in the row; a chosen one outside them takes the first place. The rest are in the list window.
  const selectedCategory = categories.find((category) => category.id === categoryId) ?? null
  const visibleCategories = selectedCategory && !categories.slice(0, VISIBLE_CATEGORIES).includes(selectedCategory)
    ? [selectedCategory, ...categories.slice(0, VISIBLE_CATEGORIES - 1)]
    : categories.slice(0, VISIBLE_CATEGORIES)

  return (
    <main className="games-page suggestions-page" lang="ar" dir="rtl">
      <div className="games-page__content suggestions-page__content">
        <GamesHeader title="اقتراحات" subtitle="صوّت للتحديات الجديدة أو اقترح تحدياً من عندك" />

        <div className="suggestions-controls">
          <div className="suggest-tabs" role="group" aria-label="نوع الاقتراحات">
            <button
              aria-pressed={kind === 'challenge'}
              className={`suggest-tabs__button${kind === 'challenge' ? ' is-selected' : ''}`}
              onClick={() => setKind('challenge')}
              type="button"
            >
              تحديات
            </button>
            <button
              aria-pressed={kind === 'category'}
              className={`suggest-tabs__button${kind === 'category' ? ' is-selected' : ''}`}
              onClick={() => setKind('category')}
              type="button"
            >
              فئات مقترحة
            </button>
          </div>
          <div className="suggest-tabs" role="group" aria-label="الترتيب">
            <button
              aria-pressed={sort === 'top'}
              className={`suggest-tabs__button${sort === 'top' ? ' is-selected' : ''}`}
              onClick={() => setSort('top')}
              type="button"
            >
              الأعلى
            </button>
            <button
              aria-pressed={sort === 'new'}
              className={`suggest-tabs__button${sort === 'new' ? ' is-selected' : ''}`}
              onClick={() => setSort('new')}
              type="button"
            >
              الأحدث
            </button>
          </div>
        </div>

        {kind === 'challenge' && categories.length > 0 && (
          <nav aria-label="تصفية حسب الفئة" className="suggest-chips">
            <button
              aria-pressed={categoryId === null}
              className={`suggest-chip${categoryId === null ? ' is-selected' : ''}`}
              onClick={() => setCategoryId(null)}
              type="button"
            >
              الكل
            </button>
            {visibleCategories.map((category) => (
              <button
                aria-pressed={categoryId === category.id}
                className={`suggest-chip${categoryId === category.id ? ' is-selected' : ''}`}
                key={category.id}
                onClick={() => setCategoryId(category.id)}
                type="button"
              >
                {category.name}
              </button>
            ))}
            <button className="suggest-chip suggest-chip--all" onClick={() => setShowCategoryList(true)} type="button">
              كل الفئات
            </button>
          </nav>
        )}

        {voteError && <p className="catalog-error" role="alert">{voteError}</p>}

        <section aria-label="الاقتراحات" className="suggestion-list">
          {loading ? (
            <p className="catalog-status" role="status">جارٍ تحميل الاقتراحات…</p>
          ) : error ? (
            <div className="catalog-error" role="alert">
              <span>{error}</span>
              <button className="text-button" onClick={() => setReloadKey((key) => key + 1)} type="button">
                إعادة المحاولة
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="catalog-status">لا توجد اقتراحات هنا بعد. كن أول من يقترح!</p>
          ) : (
            <>
              {items.map((item) => (
                <SuggestionCard
                  key={item.id}
                  onVote={handleVote}
                  suggestion={item}
                  voting={votingIds.includes(item.id)}
                />
              ))}
              {hasMore && (
                <button className="text-button suggestion-list__more" disabled={loadingMore} onClick={loadMore} type="button">
                  {loadingMore ? 'لحظة…' : 'عرض المزيد'}
                </button>
              )}
            </>
          )}
        </section>

        <button className="pixel-button pixel-button--play suggestions-add" onClick={handleSuggestClick} type="button">
          + اقترح
        </button>
      </div>

      <BottomNavigation activePage="suggestions" onNavigate={onNavigate} />

      {showForm && (
        <SuggestForm
          categories={categories}
          onClose={() => setShowForm(false)}
          onSubmitted={() => { setSort('new'); setKind('challenge'); setCategoryId(null); setReloadKey((key) => key + 1) }}
        />
      )}
      {showCategoryList && (
        <CategoryFilterDialog
          categories={categories}
          onClose={() => setShowCategoryList(false)}
          onSelect={(id) => { setCategoryId(id); setShowCategoryList(false) }}
          selectedId={categoryId}
        />
      )}
      {showGuestDialog && !showAuth && (
        <GuestNeedsAccountDialog onClose={() => setShowGuestDialog(false)} onSignIn={() => setShowAuth(true)} />
      )}
      {showAuth && user && (
        <AuthDialog
          initialView="form"
          onClose={() => { setShowAuth(false); setShowGuestDialog(false) }}
          user={user}
        />
      )}
    </main>
  )
}

export default SuggestionsPage
