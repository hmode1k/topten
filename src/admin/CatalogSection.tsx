import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  deleteCategory, deleteChallenge, getChallenge, listChallenges, saveCategory, saveChallenge, setChallengePublished,
  friendlyError, type AdminCategory, type AdminChallengeRow,
} from './api'
import ChallengeEditor, { type EditorValue } from './ChallengeEditor'

const DIFFICULTY_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' } as const

const EMPTY: EditorValue = {
  title: '', description: '', difficulty: 'medium', categoryId: '', newCategoryName: '',
  isPublished: false, dailyDate: '', answers: [],
}

type Editing = { id: string | null; value: EditorValue } | null

export default function CatalogSection({ categories, onChanged }: { categories: AdminCategory[]; onChanged: () => void }) {
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState<AdminChallengeRow[] | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      setRows(await listChallenges(filter || null))
    } catch (e) {
      setError(friendlyError((e as Error).message))
    }
  }, [filter])

  useEffect(() => { void load() }, [load])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (rows ?? []).filter((r) => !q || r.title.toLowerCase().includes(q))
  }, [rows, search])

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
      setEditing(null)
      await load()
      onChanged()
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  const startEdit = async (row: AdminChallengeRow) => {
    setError('')
    try {
      const c = await getChallenge(row.id)
      setEditing({
        id: c.id,
        value: {
          title: c.title, description: c.description ?? '', difficulty: c.difficulty,
          categoryId: c.category_id === 'daily' ? (categories.find((x) => x.id !== 'daily')?.id ?? '') : c.category_id, newCategoryName: '',
          isPublished: c.is_published, dailyDate: c.daily_date ?? '', answers: c.answers,
        },
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(friendlyError((e as Error).message))
    }
  }

  const remove = (row: AdminChallengeRow) => {
    const ok = window.confirm(`حذف "${row.title}" نهائيًا؟\nسيتم أيضًا حذف تقدّم اللاعبين وسجلّ محاولاتهم لهذا التحدي. لا يمكن التراجع.`)
    if (ok) void run(() => deleteChallenge(row.id), 'تم الحذف.')
  }

  return (
    <section>
      <CategoriesPanel categories={categories} onChanged={onChanged} />

      <h3>التحديات</h3>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice">{notice}</p>}

      {editing ? (
        <article className="admin-card">
          <h4>{editing.id ? 'تعديل تحدٍّ' : 'تحدٍّ جديد'}</h4>
          <ChallengeEditor
            mode="challenge"
            initial={editing.value}
            categories={categories}
            busy={busy}
            submitLabel="حفظ"
            onCancel={() => setEditing(null)}
            onSubmit={(v) =>
              void run(
                () => saveChallenge({
                  id: editing.id, categoryId: v.categoryId, title: v.title, description: v.description,
                  difficulty: v.difficulty, isPublished: v.isPublished, dailyDate: v.dailyDate || null, answers: v.answers,
                }),
                'تم الحفظ.',
              )
            }
          />
        </article>
      ) : (
        <>
          <div className="admin-row admin-toolbar">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="الفئة">
              <option value="">كل الفئات</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input placeholder="بحث بالعنوان" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button
              className="admin-btn admin-btn--green"
              onClick={() => setEditing({ id: null, value: { ...EMPTY, categoryId: filter && filter !== 'daily' ? filter : (categories.find((c) => c.id !== 'daily')?.id ?? '') } })}
            >
              + تحدٍّ جديد
            </button>
          </div>

          {rows === null && !error && <p className="admin-hint">جارٍ التحميل...</p>}
          {rows && visible.length === 0 && <p className="admin-hint">لا توجد تحديات.</p>}

          {visible.map((row) => (
            <article className="admin-card" key={row.id}>
              <header className="admin-card__head">
                <strong>{row.title}</strong>
                <span className={`admin-badge ${row.is_published ? 'admin-badge--on' : ''}`}>{row.is_published ? 'منشور' : 'مخفي'}</span>
              </header>
              <p className="admin-meta">
                {row.category_name} · {DIFFICULTY_LABEL[row.difficulty]} · {row.answer_count}/10 إجابات
                {row.daily_date && <> · يومي: {row.daily_date}</>}
                {row.suggested_by && <> · اقتراح: {row.suggested_by}</>}
              </p>
              <div className="admin-actions">
                <button className="admin-btn" onClick={() => void startEdit(row)}>تعديل</button>
                <button
                  className="admin-btn"
                  disabled={busy}
                  onClick={() => void run(() => setChallengePublished(row.id, !row.is_published), row.is_published ? 'تم الإخفاء.' : 'تم النشر.')}
                >
                  {row.is_published ? 'إخفاء' : 'نشر'}
                </button>
                <button className="admin-btn admin-btn--red" disabled={busy} onClick={() => remove(row)}>حذف</button>
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  )
}

function CategoriesPanel({ categories, onChanged }: { categories: AdminCategory[]; onChanged: () => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await action()
      onChanged()
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="admin-card">
      <summary><strong>الفئات ({categories.length})</strong></summary>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <ul className="admin-cats">
        {categories.map((c) => (
          <li key={c.id}>
            <span>
              {c.name} <small>({c.challenge_count})</small>
              {!c.is_published && <small> · مخفية</small>}
            </span>
            {c.id !== 'daily' && (
              <span className="admin-actions">
                <button className="admin-btn" disabled={busy} onClick={() => {
                  const next = window.prompt('الاسم الجديد:', c.name)
                  if (next && next.trim() !== c.name) void run(() => saveCategory({ id: c.id, name: next, sortOrder: null, isPublished: c.is_published }))
                }}>تسمية</button>
                <button className="admin-btn" disabled={busy} onClick={() => {
                  const next = window.prompt('رقم الترتيب:', String(c.sort_order))
                  const n = Number(next)
                  if (next !== null && Number.isFinite(n)) void run(() => saveCategory({ id: c.id, name: c.name, sortOrder: n, isPublished: c.is_published }))
                }}>ترتيب</button>
                <button className="admin-btn" disabled={busy} onClick={() => void run(() => saveCategory({ id: c.id, name: c.name, sortOrder: null, isPublished: !c.is_published }))}>
                  {c.is_published ? 'إخفاء' : 'نشر'}
                </button>
                <button className="admin-btn admin-btn--red" disabled={busy} onClick={() => {
                  if (window.confirm(`حذف الفئة "${c.name}"؟`)) void run(() => deleteCategory(c.id))
                }}>حذف</button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <form className="admin-row" onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        void run(async () => { await saveCategory({ id: null, name, sortOrder: null, isPublished: true }); setName('') })
      }}>
        <input placeholder="اسم فئة جديدة" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="admin-btn admin-btn--green" disabled={busy}>+ إضافة</button>
      </form>
    </details>
  )
}
