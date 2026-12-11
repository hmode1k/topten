import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { difficultyLabels, type ChallengeDifficulty, type GameCategory } from '../games/data'
import { friendlyError } from '../../lib/errors'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { createSuggestion, fetchSuggestions, type SuggestionKind } from './api'

const NEW_CATEGORY = 'new'
// A category other players already suggested (not approved yet); the choice looks like 'suggested:<name>'.
const SUGGESTED_PREFIX = 'suggested:'
const ANSWER_COUNT = 10
const DRAFT_KEY = 'topten-suggest-draft'

type Draft = {
  kind: SuggestionKind
  title: string
  description: string
  categoryChoice: string | null
  newCategoryName: string
  showAnswers: boolean
  answers: string[]
  aliases: string[]
  difficulty: ChallengeDifficulty
}

// The unsent suggestion is kept in this browser, so leaving the page (to check something elsewhere) does not lose it.
function loadDraft(): Partial<Draft> {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as Partial<Draft>) : {}
  } catch {
    return {}
  }
}

function saveDraft(draft: Draft | null) {
  try {
    if (draft) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else window.localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* storage can be blocked; the form still works without it */
  }
}

function listOf(value: unknown): string[] {
  const list = Array.isArray(value) ? value.map((item) => (typeof item === 'string' ? item : '')) : []
  return Array.from({ length: ANSWER_COUNT }, (_, index) => list[index] ?? '')
}

type SuggestFormProps = {
  categories: GameCategory[]
  onClose: () => void
  /** Called after a suggestion was saved, so the list can reload. */
  onSubmitted: () => void
}

/** The "suggest a challenge or a category" dialog (accounts only; guests see a different dialog). */
function SuggestForm({ categories, onClose, onSubmitted }: SuggestFormProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const [draft] = useState(loadDraft)
  const [kind, setKind] = useState<SuggestionKind>(draft.kind === 'category' ? 'category' : 'challenge')
  const [title, setTitle] = useState(typeof draft.title === 'string' ? draft.title : '')
  const [description, setDescription] = useState(typeof draft.description === 'string' ? draft.description : '')
  const [categoryChoice, setCategoryChoice] = useState<string | null>(typeof draft.categoryChoice === 'string' ? draft.categoryChoice : null)
  const [categoryQuery, setCategoryQuery] = useState('')
  // The category list is a drop-down: it opens when the field is tapped and closes after a choice.
  const [pickerOpen, setPickerOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState(typeof draft.newCategoryName === 'string' ? draft.newCategoryName : '')
  const [showAnswers, setShowAnswers] = useState(draft.showAnswers === true)
  const [answers, setAnswers] = useState<string[]>(() => listOf(draft.answers))
  // Other accepted spellings for each answer, typed as one comma separated text per answer.
  const [aliases, setAliases] = useState<string[]>(() => listOf(draft.aliases))
  const [suggestedCategories, setSuggestedCategories] = useState<string[]>([])
  const [difficulty, setDifficulty] = useState<ChallengeDifficulty>(
    draft.difficulty && draft.difficulty in difficultyLabels ? draft.difficulty : 'medium',
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  // Save the draft as it is typed (and drop it once the suggestion was sent).
  useEffect(() => {
    if (sent) {
      saveDraft(null)
      return
    }
    const empty = !title && !description && !newCategoryName && answers.every((a) => !a) && aliases.every((a) => !a)
    saveDraft(empty ? null : { kind, title, description, categoryChoice, newCategoryName, showAnswers, answers, aliases, difficulty })
  }, [sent, kind, title, description, categoryChoice, newCategoryName, showAnswers, answers, aliases, difficulty])

  // Categories other players suggested also appear in the list, so the same one is not suggested again.
  useEffect(() => {
    let current = true
    fetchSuggestions({ kind: 'category', categoryId: null, sort: 'top', offset: 0, limit: 50 })
      .then((list) => { if (current) setSuggestedCategories(list.map((item) => item.title)) })
      .catch((loadError: unknown) => console.error('Could not load suggested categories:', loadError))
    return () => { current = false }
  }, [])

  const filteredSuggested = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase()
    return query ? suggestedCategories.filter((name) => name.toLowerCase().includes(query)) : suggestedCategories
  }, [suggestedCategories, categoryQuery])

  const selectedCategoryLabel = useMemo(() => {
    if (categoryChoice === null) return ''
    if (categoryChoice === NEW_CATEGORY) return '+ فئة جديدة'
    if (categoryChoice.startsWith(SUGGESTED_PREFIX)) return categoryChoice.slice(SUGGESTED_PREFIX.length)
    return categories.find((category) => category.id === categoryChoice)?.name ?? ''
  }, [categoryChoice, categories])

  function chooseCategory(choice: string) {
    setCategoryChoice(choice)
    setCategoryQuery('')
    setPickerOpen(false)
    setError('')
  }

  const filteredCategories = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase()
    return query ? categories.filter((category) => category.name.toLowerCase().includes(query)) : categories
  }, [categories, categoryQuery])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setError(kind === 'challenge' ? 'اكتب عنوان التحدي.' : 'اكتب اسم الفئة.')
      return
    }
    if (kind === 'challenge') {
      if (categoryChoice === null) {
        setError('اختر فئة، أو اقترح فئة جديدة.')
        return
      }
      if (categoryChoice === NEW_CATEGORY && !newCategoryName.trim()) {
        setError('اكتب اسم الفئة الجديدة.')
        return
      }
    }
    setBusy(true)
    setError('')
    try {
      await createSuggestion({
        kind,
        title: title.trim(),
        description: description.trim(),
        categoryId: kind === 'challenge' && categoryChoice !== NEW_CATEGORY && !categoryChoice?.startsWith(SUGGESTED_PREFIX)
          ? categoryChoice
          : null,
        newCategoryName: kind !== 'challenge' ? null
          : categoryChoice === NEW_CATEGORY ? newCategoryName.trim()
          : categoryChoice?.startsWith(SUGGESTED_PREFIX) ? categoryChoice.slice(SUGGESTED_PREFIX.length)
          : null,
        difficulty,
        answers: kind === 'challenge'
          ? answers
              .map((answer, index) => ({
                label: answer.trim(),
                aliases: aliases[index].split(/[,،\n]/).map((alias) => alias.trim()).filter(Boolean),
              }))
              .filter((answer) => answer.label)
          : [],
      })
      setSent(true)
      onSubmitted()
    } catch (submitError) {
      setError(friendlyError(submitError, 'تعذّر إرسال الاقتراح. جرّب مرة أخرى.'))
    }
    setBusy(false)
  }

  function changeKind(next: SuggestionKind) {
    setKind(next)
    setError('')
  }

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="suggest-title"
        aria-modal="true"
        className="auth-dialog suggest-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <button aria-label="إغلاق" className="auth-dialog__close" onClick={onClose} type="button">×</button>
        {sent ? (
          <div className="auth-welcome">
            <h2 id="suggest-title">وصلنا اقتراحك ✔</h2>
            <p>شكراً! سنراجعه، وإذا قُبل فسيُضاف إلى اللعبة.</p>
            <button className="auth-primary" onClick={onClose} type="button">تمام</button>
          </div>
        ) : (
          <>
            <header className="auth-dialog__header">
              <h2 id="suggest-title">اقترح شيئاً جديداً</h2>
              <p>يمكنك اقتراح تحدٍّ أو فئة كاملة.</p>
            </header>
            <div className="suggest-kind" role="group" aria-label="نوع الاقتراح">
              <button
                aria-pressed={kind === 'challenge'}
                className={`suggest-kind__button${kind === 'challenge' ? ' is-selected' : ''}`}
                onClick={() => changeKind('challenge')}
                type="button"
              >
                تحدي
              </button>
              <button
                aria-pressed={kind === 'category'}
                className={`suggest-kind__button${kind === 'category' ? ' is-selected' : ''}`}
                onClick={() => changeKind('category')}
                type="button"
              >
                فئة
              </button>
            </div>

            <form className="auth-form suggest-form" onSubmit={handleSubmit}>
              <label htmlFor="suggest-title-input">{kind === 'challenge' ? 'عنوان التحدي' : 'اسم الفئة'}</label>
              <input
                id="suggest-title-input"
                maxLength={kind === 'challenge' ? 100 : 60}
                onChange={(event) => { setTitle(event.target.value); setError('') }}
                placeholder={kind === 'challenge' ? 'مثال: أشهر 10 مطاعم شاورما' : 'مثال: أفلام'}
                required
                value={title}
              />

              {kind === 'challenge' && (
                <>
                  <label htmlFor="suggest-category-search">الفئة</label>
                  <input
                    aria-controls="suggest-category-list"
                    aria-expanded={pickerOpen}
                    autoComplete="off"
                    id="suggest-category-search"
                    onBlur={() => { setPickerOpen(false); setCategoryQuery('') }}
                    onChange={(event) => { setCategoryQuery(event.target.value); setPickerOpen(true) }}
                    onClick={() => setPickerOpen(true)}
                    onFocus={() => setPickerOpen(true)}
                    onKeyDown={(event) => { if (event.key === 'Escape' && pickerOpen) { event.stopPropagation(); setPickerOpen(false) } }}
                    placeholder={selectedCategoryLabel || 'اختر فئة أو ابحث عن فئة…'}
                    role="combobox"
                    type="text"
                    value={pickerOpen ? categoryQuery : selectedCategoryLabel}
                  />
                  {pickerOpen && (
                  // Pressing an option must not blur the field first, or the list would close before the click lands.
                  <div
                    aria-label="الفئات"
                    className="suggest-categories"
                    id="suggest-category-list"
                    onMouseDown={(event) => event.preventDefault()}
                    role="listbox"
                  >
                    {filteredCategories.map((category) => (
                      <button
                        aria-selected={categoryChoice === category.id}
                        className={`suggest-categories__option${categoryChoice === category.id ? ' is-selected' : ''}`}
                        key={category.id}
                        onClick={() => chooseCategory(category.id)}
                        role="option"
                        type="button"
                      >
                        {category.name}
                      </button>
                    ))}
                    {filteredSuggested.map((name) => (
                      <button
                        aria-selected={categoryChoice === SUGGESTED_PREFIX + name}
                        className={`suggest-categories__option suggest-categories__option--suggested${categoryChoice === SUGGESTED_PREFIX + name ? ' is-selected' : ''}`}
                        key={SUGGESTED_PREFIX + name}
                        onClick={() => chooseCategory(SUGGESTED_PREFIX + name)}
                        role="option"
                        type="button"
                      >
                        {name} <small>(مقترحة)</small>
                      </button>
                    ))}
                    {filteredCategories.length === 0 && filteredSuggested.length === 0 && (
                      <p className="suggest-categories__empty">لا توجد فئة بهذا الاسم.</p>
                    )}
                    <button
                      aria-selected={categoryChoice === NEW_CATEGORY}
                      className={`suggest-categories__option suggest-categories__option--new${categoryChoice === NEW_CATEGORY ? ' is-selected' : ''}`}
                      onClick={() => chooseCategory(NEW_CATEGORY)}
                      role="option"
                      type="button"
                    >
                      + لم تجد فئتك؟ اقترحها
                    </button>
                  </div>
                  )}
                  {categoryChoice === NEW_CATEGORY && (
                    <>
                      <label htmlFor="suggest-new-category">اسم الفئة الجديدة</label>
                      <input
                        id="suggest-new-category"
                        maxLength={60}
                        onChange={(event) => { setNewCategoryName(event.target.value); setError('') }}
                        placeholder="مثال: ألعاب فيديو"
                        value={newCategoryName}
                      />
                    </>
                  )}
                </>
              )}

              {kind === 'challenge' && (
                <>
                  <span className="suggest-label" id="suggest-difficulty-label">الصعوبة</span>
                  <div aria-labelledby="suggest-difficulty-label" className="suggest-kind suggest-difficulty-group" role="group">
                    {(['easy', 'medium', 'hard'] as const).map((level) => (
                      <button
                        aria-pressed={difficulty === level}
                        className={`suggest-kind__button${difficulty === level ? ' is-selected' : ''}`}
                        key={level}
                        onClick={() => setDifficulty(level)}
                        type="button"
                      >
                        {difficultyLabels[level]}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <label htmlFor="suggest-description">الوصف (اختياري)</label>
              <textarea
                id="suggest-description"
                maxLength={300}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="شرح قصير للتحدي"
                rows={2}
                value={description}
              />

              {kind === 'challenge' && (
                <>
                  <button
                    aria-expanded={showAnswers}
                    className="suggest-answers-toggle"
                    onClick={() => setShowAnswers((value) => !value)}
                    type="button"
                  >
                    {showAnswers ? '− إخفاء الإجابات' : '+ أضف الإجابات (اختياري)'}
                  </button>
                  {showAnswers && (
                    <div className="suggest-answers">
                      <p className="suggest-answers__hint">
                        اكتب البدائل المقبولة لكل إجابة مفصولة بفاصلة، مثل: ميسي، ليونيل ميسي، Messi
                      </p>
                      {answers.map((answer, index) => (
                        <div className="suggest-answer" key={index}>
                          <input
                            aria-label={`الإجابة ${index + 1}`}
                            maxLength={60}
                            onChange={(event) => {
                              const next = [...answers]
                              next[index] = event.target.value
                              setAnswers(next)
                            }}
                            placeholder={`${index + 1}`}
                            value={answer}
                          />
                          <input
                            aria-label={`بدائل مقبولة للإجابة ${index + 1}`}
                            className="suggest-answer__aliases"
                            onChange={(event) => {
                              const next = [...aliases]
                              next[index] = event.target.value
                              setAliases(next)
                            }}
                            placeholder="بدائل مقبولة (اختياري)"
                            value={aliases[index]}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {error && <p aria-live="polite" className="auth-error">{error}</p>}
              <button className="auth-primary" disabled={busy} type="submit">
                {busy ? 'لحظة من فضلك…' : 'إرسال الاقتراح'}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

export default SuggestForm
