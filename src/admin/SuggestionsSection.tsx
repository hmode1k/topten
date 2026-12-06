import { useCallback, useEffect, useState } from 'react'
import {
  approveSuggestion, listSuggestions, rejectSuggestion, updateSuggestion,
  type AdminCategory, type AdminSuggestion,
} from './api'
import ChallengeEditor, { type EditorValue } from './ChallengeEditor'

const STATUS_TABS = [
  { id: 'pending', label: 'قيد المراجعة' },
  { id: 'approved', label: 'المقبولة' },
  { id: 'rejected', label: 'المرفوضة' },
]
const DIFFICULTY_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' } as const

function toEditorValue(s: AdminSuggestion): EditorValue {
  return {
    title: s.title,
    description: s.description ?? '',
    difficulty: s.difficulty ?? 'medium',
    categoryId: s.category_id ?? '',
    newCategoryName: s.new_category_name ?? '',
    isPublished: true,
    dailyDate: '',
    answers: s.answers,
  }
}

export default function SuggestionsSection({ categories, onChanged }: { categories: AdminCategory[]; onChanged: () => void }) {
  const [status, setStatus] = useState('pending')
  const [items, setItems] = useState<AdminSuggestion[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError('')
    try {
      setItems(await listSuggestions(status))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [status])

  useEffect(() => {
    setItems(null)
    setEditingId(null)
    void load()
  }, [load])

  const run = async (id: string, action: () => Promise<unknown>, done: string) => {
    setBusyId(id)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
      setEditingId(null)
      await load()
      onChanged()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const reject = (s: AdminSuggestion) => {
    const note = window.prompt('سبب الرفض (اختياري):', '')
    if (note === null) return
    void run(s.id, () => rejectSuggestion(s.id, note), 'تم الرفض.')
  }

  const approve = (s: AdminSuggestion) => {
    if (!window.confirm(`قبول "${s.title}" ونشره؟`)) return
    void run(s.id, () => approveSuggestion(s.id), 'تم القبول والنشر.')
  }

  return (
    <section>
      <div className="admin-tabs admin-tabs--small">
        {STATUS_TABS.map((t) => (
          <button key={t.id} className={status === t.id ? 'is-active' : ''} onClick={() => setStatus(t.id)}>{t.label}</button>
        ))}
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice">{notice}</p>}
      {items === null && !error && <p className="admin-hint">جارٍ التحميل...</p>}
      {items?.length === 0 && <p className="admin-hint">لا يوجد شيء هنا.</p>}

      {items?.map((s) => (
        <article className="admin-card" key={s.id}>
          {editingId === s.id && s.kind === 'challenge' ? (
            <ChallengeEditor
              mode="suggestion"
              initial={toEditorValue(s)}
              categories={categories}
              busy={busyId === s.id}
              submitLabel="حفظ التعديلات"
              onCancel={() => setEditingId(null)}
              onSubmit={(v) =>
                void run(
                  s.id,
                  () => updateSuggestion({
                    id: s.id, title: v.title, description: v.description, difficulty: v.difficulty,
                    categoryId: v.categoryId || null, newCategoryName: v.categoryId ? null : v.newCategoryName,
                    answers: v.answers,
                  }),
                  'تم حفظ التعديلات.',
                )
              }
            />
          ) : editingId === s.id ? (
            <CategorySuggestionEdit
              suggestion={s}
              busy={busyId === s.id}
              onCancel={() => setEditingId(null)}
              onSave={(title, description) =>
                void run(
                  s.id,
                  () => updateSuggestion({
                    id: s.id, title, description, difficulty: 'medium', categoryId: null, newCategoryName: null, answers: [],
                  }),
                  'تم حفظ التعديلات.',
                )
              }
            />
          ) : (
            <>
              <header className="admin-card__head">
                <strong>{s.title}</strong>
                <span className="admin-badge">{s.kind === 'category' ? 'فئة' : 'تحدٍّ'}</span>
              </header>
              <p className="admin-meta">
                من: <b>{s.author_name ?? 'مجهول'}</b> · الأصوات: {s.score}
                {s.kind === 'challenge' && (
                  <> · الفئة: {s.category_name ?? '—'}{s.new_category_name && ' (جديدة)'} · {s.difficulty ? DIFFICULTY_LABEL[s.difficulty] : ''}</>
                )}
              </p>
              {s.description && <p>{s.description}</p>}
              {s.kind === 'challenge' && (
                <ol className="admin-answer-list">
                  {s.answers.map((a, i) => (
                    <li key={i}>
                      {a.label}
                      {a.aliases.length > 0 && <small> ({a.aliases.join('، ')})</small>}
                    </li>
                  ))}
                </ol>
              )}
              {s.review_note && <p className="admin-meta">ملاحظة: {s.review_note}</p>}
              {status === 'pending' && (
                <div className="admin-actions">
                  <button className="admin-btn admin-btn--green" disabled={busyId === s.id} onClick={() => approve(s)}>قبول</button>
                  <button className="admin-btn" disabled={busyId === s.id} onClick={() => setEditingId(s.id)}>تعديل</button>
                  <button className="admin-btn admin-btn--red" disabled={busyId === s.id} onClick={() => reject(s)}>رفض</button>
                </div>
              )}
            </>
          )}
        </article>
      ))}
    </section>
  )
}

function CategorySuggestionEdit(props: {
  suggestion: AdminSuggestion; busy: boolean; onCancel: () => void; onSave: (title: string, description: string) => void
}) {
  const [title, setTitle] = useState(props.suggestion.title)
  const [description, setDescription] = useState(props.suggestion.description ?? '')
  return (
    <form className="admin-form" onSubmit={(e) => { e.preventDefault(); props.onSave(title, description) }}>
      <label>اسم الفئة<input value={title} maxLength={100} required onChange={(e) => setTitle(e.target.value)} /></label>
      <label>الوصف<textarea value={description} maxLength={300} rows={2} onChange={(e) => setDescription(e.target.value)} /></label>
      <div className="admin-actions">
        <button type="submit" className="admin-btn admin-btn--green" disabled={props.busy}>حفظ</button>
        <button type="button" className="admin-btn" onClick={props.onCancel}>إلغاء</button>
      </div>
    </form>
  )
}
