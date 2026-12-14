import { useState } from 'react'
import { AiError, suggestAliases, type AdminCategory, type AnswerItem, type Difficulty } from './api'

export type EditorValue = {
  title: string
  description: string
  difficulty: Difficulty
  categoryId: string // '' when a new category name is used
  newCategoryName: string
  isPublished: boolean
  dailyDate: string
  answers: AnswerItem[]
}

type Props = {
  mode: 'suggestion' | 'challenge'
  initial: EditorValue
  categories: AdminCategory[]
  busy: boolean
  submitLabel: string
  onSubmit: (value: EditorValue) => void
  onCancel: () => void
}

const SLOTS = 10
const MAX_ALIASES = 20 // the database limit for one answer

function padAnswers(answers: AnswerItem[]): AnswerItem[] {
  const rows = answers.slice(0, SLOTS)
  while (rows.length < SLOTS) rows.push({ label: '', aliases: [] })
  return rows
}

// The same form edits a suggestion (before approving) and a real challenge.
export default function ChallengeEditor({ mode, initial, categories, busy, submitLabel, onSubmit, onCancel }: Props) {
  const [value, setValue] = useState<EditorValue>({ ...initial, answers: padAnswers(initial.answers) })
  // Aliases are typed as comma separated text; keep the raw text while typing.
  const [aliasText, setAliasText] = useState<string[]>(() => padAnswers(initial.answers).map((a) => a.aliases.join('، ')))

  const set = <K extends keyof EditorValue>(key: K, v: EditorValue[K]) => setValue((old) => ({ ...old, [key]: v }))

  const setLabel = (index: number, label: string) =>
    setValue((old) => ({ ...old, answers: old.answers.map((a, i) => (i === index ? { ...a, label } : a)) }))

  const setAliases = (index: number, text: string) => {
    setAliasText((old) => old.map((t, i) => (i === index ? text : t)))
    const aliases = text.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean)
    setValue((old) => ({ ...old, answers: old.answers.map((a, i) => (i === index ? { ...a, aliases } : a)) }))
  }

  // AI suggestions are merged into what is already there (never replacing it), without duplicates.
  const [aiBusy, setAiBusy] = useState<number | 'all' | null>(null)
  const [aiMessage, setAiMessage] = useState('')
  // On a failure the short message stays in the form; the full technical text opens in a window.
  const [aiDetail, setAiDetail] = useState('')
  const [aiDetailOpen, setAiDetailOpen] = useState(false)

  const showAiError = (error: unknown) => {
    setAiMessage(error instanceof Error ? error.message : 'تعذر الاتصال بالذكاء الاصطناعي.')
    setAiDetail(error instanceof AiError ? error.detail : error instanceof Error ? error.message : String(error))
  }

  const mergeAliases = (index: number, extra: string[]) => {
    const seen = new Set<string>()
    const merged: string[] = []
    const current = value.answers[index]?.aliases ?? []
    for (const alias of [...current, ...extra]) {
      const key = alias.trim().toLowerCase()
      if (!key || seen.has(key) || merged.length >= MAX_ALIASES) continue
      seen.add(key)
      merged.push(alias.trim())
    }
    setAliases(index, merged.join('، '))
    return merged.length - current.length
  }

  const askAi = async (index: number) => {
    const label = value.answers[index].label.trim()
    if (!label) return
    setAiBusy(index)
    setAiMessage('')
    setAiDetail('')
    try {
      const added = mergeAliases(index, await suggestAliases(label))
      setAiMessage(added > 0 ? `أُضيف ${added} بديل للإجابة ${index + 1}.` : `لا بدائل جديدة للإجابة ${index + 1}.`)
    } catch (error) {
      showAiError(error)
    } finally {
      setAiBusy(null)
    }
  }

  // One request per answer, one after another, to stay under the AI's per-minute limit.
  const askAiForAll = async () => {
    setAiBusy('all')
    setAiMessage('')
    setAiDetail('')
    let total = 0
    try {
      for (let i = 0; i < SLOTS; i++) {
        const label = value.answers[i].label.trim()
        if (!label) continue
        total += mergeAliases(i, await suggestAliases(label))
      }
      setAiMessage(`تمت الإضافة: ${total} بديل.`)
    } catch (error) {
      showAiError(error)
    } finally {
      setAiBusy(null)
    }
  }

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= SLOTS) return
    const swap = <T,>(list: T[]) => {
      const copy = [...list]
      ;[copy[index], copy[target]] = [copy[target], copy[index]]
      return copy
    }
    setValue((old) => ({ ...old, answers: swap(old.answers) }))
    setAliasText((old) => swap(old))
  }

  const filled = value.answers.filter((a) => a.label.trim()).length

  return (
    <form
      className="admin-form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ ...value, answers: value.answers.filter((a) => a.label.trim()) })
      }}
    >
      <label>
        العنوان
        <input value={value.title} maxLength={100} required onChange={(e) => set('title', e.target.value)} />
      </label>
      <label>
        الوصف
        <textarea value={value.description} maxLength={300} rows={2} onChange={(e) => set('description', e.target.value)} />
      </label>

      <div className="admin-row">
        <label>
          الصعوبة
          <select value={value.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty)}>
            <option value="easy">سهل</option>
            <option value="medium">متوسط</option>
            <option value="hard">صعب</option>
          </select>
        </label>
        <label>
          الفئة
          <select
            value={value.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
            disabled={mode === 'challenge' && !!value.dailyDate}
          >
            {mode === 'suggestion' && <option value="">— فئة جديدة —</option>}
            {categories.filter((c) => c.id !== 'daily').map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </div>

      {mode === 'suggestion' && !value.categoryId && (
        <label>
          اسم الفئة الجديدة
          <input value={value.newCategoryName} maxLength={60} onChange={(e) => set('newCategoryName', e.target.value)} />
        </label>
      )}

      {mode === 'challenge' && (
        <div className="admin-row">
          <label>
            تاريخ التحدي اليومي (اختياري)
            <input type="date" value={value.dailyDate} onChange={(e) => set('dailyDate', e.target.value)} />
          </label>
          <label className="admin-check">
            <input type="checkbox" checked={value.isPublished} onChange={(e) => set('isPublished', e.target.checked)} />
            منشور
          </label>
        </div>
      )}

      <h4>الإجابات ({filled}/10) — الترتيب من ١ إلى ١٠</h4>
      <p className="admin-hint">اكتب البدائل المقبولة لكل إجابة مفصولة بفاصلة، مثل: ميسي، ليونيل ميسي، Messi</p>
      <div className="admin-ai-bar">
        <button type="button" className="admin-btn" onClick={askAiForAll} disabled={aiBusy !== null || filled === 0}>
          {aiBusy === 'all' ? '...' : 'اقترح بدائل للكل'}
        </button>
        {aiMessage && !aiDetail && <span className="admin-hint" aria-live="polite">{aiMessage}</span>}
        {aiMessage && aiDetail && (
          <button type="button" className="admin-ai-error" onClick={() => setAiDetailOpen(true)}>
            {aiMessage} — اضغط لعرض التفاصيل
          </button>
        )}
      </div>
      {aiDetailOpen && (
        <div className="admin-modal" role="presentation" onClick={() => setAiDetailOpen(false)}>
          <div className="admin-modal__box" role="dialog" aria-modal="true" aria-label="تفاصيل الخطأ" onClick={(e) => e.stopPropagation()}>
            <h4>تفاصيل الخطأ</h4>
            <pre className="admin-modal__text" dir="ltr">{aiDetail}</pre>
            <div className="admin-actions">
              <button type="button" className="admin-btn" onClick={() => void navigator.clipboard?.writeText(aiDetail).catch(() => undefined)}>نسخ</button>
              <button type="button" className="admin-btn" onClick={() => setAiDetailOpen(false)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
      <ol className="admin-answers">
        {value.answers.map((answer, index) => (
          <li key={index}>
            <span className="admin-slot">{index + 1}</span>
            <div className="admin-answer-fields">
              <input placeholder="الإجابة" value={answer.label} maxLength={60} onChange={(e) => setLabel(index, e.target.value)} />
              <div className="admin-alias-row">
                <input placeholder="بدائل مقبولة (اختياري)" value={aliasText[index]} onChange={(e) => setAliases(index, e.target.value)} />
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => askAi(index)}
                  disabled={aiBusy !== null || !answer.label.trim()}
                >
                  {aiBusy === index ? '...' : 'اقترح بدائل'}
                </button>
              </div>
            </div>
            <div className="admin-move">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="للأعلى">▲</button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === SLOTS - 1} aria-label="للأسفل">▼</button>
            </div>
          </li>
        ))}
      </ol>

      <div className="admin-actions">
        <button type="submit" className="admin-btn admin-btn--green" disabled={busy}>{busy ? '...' : submitLabel}</button>
        <button type="button" className="admin-btn" onClick={onCancel} disabled={busy}>إلغاء</button>
      </div>
    </form>
  )
}
