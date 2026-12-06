import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  deleteChallenge, friendlyError, getChallenge, listChallenges, listDailies, saveChallenge, scheduleDailies,
  unscheduleDaily, type AdminCategory, type AdminChallengeRow, type AdminDaily,
} from './api'
import ChallengeEditor, { type EditorValue } from './ChallengeEditor'

const DIFFICULTY_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' } as const
const UPCOMING_DAYS = 30

// Dates are plain "YYYY-MM-DD" text (Damascus days, as the server counts them), so no time zone surprises.
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
function dayLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
}

type Editing = { id: string | null; value: EditorValue } | null

export default function DailySection({ categories }: { categories: AdminCategory[] }) {
  const [today, setToday] = useState('')
  const [dailies, setDailies] = useState<AdminDaily[] | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const firstCategory = categories.find((c) => c.id !== 'daily')?.id ?? ''

  const load = useCallback(async () => {
    setError('')
    try {
      const data = await listDailies()
      setToday(data.today)
      setDailies(data.items)
    } catch (e) {
      setError(friendlyError((e as Error).message))
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const byDate = useMemo(() => new Map((dailies ?? []).map((d) => [d.daily_date, d])), [dailies])
  const lastUpcoming = today ? addDays(today, UPCOMING_DAYS - 1) : ''
  const upcomingDates = useMemo(
    () => (today ? Array.from({ length: UPCOMING_DAYS }, (_, i) => addDays(today, i)) : []),
    [today],
  )
  const later = (dailies ?? []).filter((d) => lastUpcoming && d.daily_date > lastUpcoming)
  const past = (dailies ?? []).filter((d) => today && d.daily_date < today).reverse()
  const emptyCount = upcomingDates.filter((d) => !byDate.has(d)).length

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
      setEditing(null)
      await load()
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusy(false)
    }
  }

  const addFor = (date: string) => {
    setNotice('')
    setEditing({
      id: null,
      value: {
        title: '', description: '', difficulty: 'medium', categoryId: firstCategory, newCategoryName: '',
        isPublished: true, dailyDate: date, answers: [],
      },
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const edit = async (d: AdminDaily) => {
    setError('')
    try {
      const c = await getChallenge(d.id)
      setEditing({
        id: c.id,
        value: {
          title: c.title, description: c.description ?? '', difficulty: c.difficulty, categoryId: firstCategory,
          newCategoryName: '', isPublished: c.is_published, dailyDate: c.daily_date ?? '', answers: c.answers,
        },
      })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(friendlyError((e as Error).message))
    }
  }

  const remove = (d: AdminDaily) => {
    if (window.confirm(`حذف "${d.title}" نهائيًا؟\nسيتم أيضًا حذف تقدّم اللاعبين وسجلّ محاولاتهم لهذا التحدي. لا يمكن التراجع.`)) {
      void run(() => deleteChallenge(d.id), 'تم الحذف.')
    }
  }

  const unschedule = (d: AdminDaily) => {
    const names = categories.filter((c) => c.id !== 'daily').map((c, i) => `${i + 1}) ${c.name}`).join('\n')
    const answer = window.prompt(`نقل "${d.title}" إلى أي فئة؟ (يصبح مخفيًا)\n${names}\nاكتب الرقم:`, '1')
    if (answer === null) return
    const target = categories.filter((c) => c.id !== 'daily')[Number(answer) - 1]
    if (!target) { setError('رقم غير صحيح.'); return }
    void run(() => unscheduleDaily(d.id, target.id), 'تم إلغاء الجدولة.')
  }

  const row = (date: string, d: AdminDaily | undefined, readOnly = false) => (
    <article className={`admin-card admin-day ${date === today ? 'admin-day--today' : ''}`} key={date}>
      <header className="admin-card__head">
        <strong>{dayLabel(date)}</strong>
        <span className="admin-meta" dir="ltr">{date}{date === today && ' · اليوم'}</span>
      </header>
      {d ? (
        <>
          <p>
            {d.title}{' '}
            <span className={`admin-badge ${d.is_published ? 'admin-badge--on' : ''}`}>{d.is_published ? 'منشور' : 'مخفي'}</span>
          </p>
          <p className="admin-meta">{DIFFICULTY_LABEL[d.difficulty]} · {d.answer_count}/10 إجابات</p>
          <div className="admin-actions">
            <button className="admin-btn" disabled={busy} onClick={() => void edit(d)}>تعديل</button>
            {!readOnly && <button className="admin-btn" disabled={busy} onClick={() => unschedule(d)}>إلغاء الجدولة</button>}
            <button className="admin-btn admin-btn--red" disabled={busy} onClick={() => remove(d)}>حذف</button>
          </div>
        </>
      ) : (
        <div className="admin-actions">
          <span className="admin-hint">فارغ</span>
          <button className="admin-btn admin-btn--green" disabled={busy} onClick={() => addFor(date)}>+ إضافة</button>
        </div>
      )}
    </article>
  )

  if (editing) {
    return (
      <section>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <article className="admin-card">
          <h4>{editing.id ? 'تعديل تحدٍّ يومي' : 'تحدٍّ يومي جديد'}</h4>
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
      </section>
    )
  }

  return (
    <section>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice">{notice}</p>}
      {dailies === null && !error && <p className="admin-hint">جارٍ التحميل...</p>}

      {dailies && (
        <>
          <p className="admin-meta">
            أيام فارغة خلال الـ{UPCOMING_DAYS} يومًا القادمة: <b>{emptyCount}</b>
            {emptyCount > 0 && ' — اللاعبون لا يجدون تحديًا يوميًا في الأيام الفارغة.'}
          </p>

          <BulkSchedule today={today} categories={categories} busy={busy} onDone={(msg) => { setNotice(msg); void load() }} onError={setError} />

          <h3>القادمة</h3>
          {upcomingDates.map((date) => row(date, byDate.get(date)))}

          {later.length > 0 && (
            <>
              <h3>بعد ذلك</h3>
              {later.map((d) => row(d.daily_date, d))}
            </>
          )}

          {past.length > 0 && (
            <details className="admin-card">
              <summary><strong>السابقة ({past.length})</strong></summary>
              {past.map((d) => row(d.daily_date, d, true))}
            </details>
          )}
        </>
      )}
    </section>
  )
}

// Pick existing challenges (in the order they should appear) and give them consecutive free days.
function BulkSchedule(props: {
  today: string
  categories: AdminCategory[]
  busy: boolean
  onDone: (message: string) => void
  onError: (message: string) => void
}) {
  const [rows, setRows] = useState<AdminChallengeRow[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [start, setStart] = useState(props.today)
  const [search, setSearch] = useState('')
  const [working, setWorking] = useState(false)

  useEffect(() => {
    listChallenges(null)
      .then((all) => setRows(all.filter((r) => !r.daily_date && r.answer_count === 10)))
      .catch((e) => props.onError(friendlyError((e as Error).message)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const visible = (rows ?? []).filter((r) => !search.trim() || r.title.toLowerCase().includes(search.trim().toLowerCase()))
  const toggle = (id: string) => setPicked((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))
  const byId = new Map((rows ?? []).map((r) => [r.id, r]))

  const submit = async () => {
    if (!window.confirm(`جدولة ${picked.length} تحديًا ابتداءً من ${start}؟\nستنتقل من فئاتها إلى التحديات اليومية وتصبح منشورة.`)) return
    setWorking(true)
    props.onError('')
    try {
      const last = await scheduleDailies(start, picked)
      setPicked([])
      setRows((old) => (old ?? []).filter((r) => !picked.includes(r.id)))
      props.onDone(`تمت الجدولة حتى ${last}.`)
    } catch (e) {
      props.onError(friendlyError((e as Error).message))
    } finally {
      setWorking(false)
    }
  }

  return (
    <details className="admin-card">
      <summary><strong>جدولة عدة أيام دفعة واحدة</strong></summary>
      <p className="admin-hint">
        اختر تحديات موجودة (فقط التي لديها 10 إجابات) بالترتيب الذي تريده. تأخذ أيامًا متتالية فارغة ابتداءً من التاريخ، والأيام المحجوزة تُتخطّى.
        لتحدٍّ جديد استخدم زر «إضافة» في اليوم المطلوب.
      </p>
      <div className="admin-form">
        <label>
          تبدأ من
          <input type="date" value={start} min={props.today} onChange={(e) => setStart(e.target.value)} />
        </label>
        <input placeholder="بحث بالعنوان" value={search} onChange={(e) => setSearch(e.target.value)} />
        {rows === null && <p className="admin-hint">جارٍ التحميل...</p>}
        {rows && visible.length === 0 && <p className="admin-hint">لا توجد تحديات مناسبة.</p>}
        <ul className="admin-pick">
          {visible.map((r) => {
            const index = picked.indexOf(r.id)
            return (
              <li key={r.id}>
                <label className="admin-check">
                  <input type="checkbox" checked={index >= 0} onChange={() => toggle(r.id)} />
                  <span>{r.title} <small>({r.category_name})</small></span>
                  {index >= 0 && <span className="admin-order">{index + 1}</span>}
                </label>
              </li>
            )
          })}
        </ul>
        {picked.length > 0 && (
          <p className="admin-meta">المختارة بالترتيب: {picked.map((id) => byId.get(id)?.title).join(' ← ')}</p>
        )}
        <button
          className="admin-btn admin-btn--green"
          disabled={working || props.busy || picked.length === 0 || !start}
          onClick={() => void submit()}
        >
          {working ? '...' : `جدولة (${picked.length})`}
        </button>
      </div>
    </details>
  )
}
