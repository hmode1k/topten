import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  deleteUser, friendlyError, listUsers, resetUserHearts, setUserBanned, setUserName,
  type AdminUser, type UserFilter,
} from './api'

const PAGE_SIZE = 25
const FILTERS: { id: UserFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'email', label: 'بريد' },
  { id: 'google', label: 'Google' },
  { id: 'guest', label: 'ضيوف' },
  { id: 'banned', label: 'المحظورون' },
]

function methodLabel(user: AdminUser): string {
  if (user.is_anonymous) return 'ضيف'
  const names = user.providers.split(',').filter(Boolean).map((p) => (p === 'email' ? 'بريد' : p === 'google' ? 'Google' : p))
  return names.join(' + ') || 'غير معروف'
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function PlayersSection() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<UserFilter>('all')
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [total, setTotal] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError('')
    try {
      const data = await listUsers(search, filter, 0, PAGE_SIZE)
      setUsers(data.users)
      setTotal(data.total)
    } catch (e) {
      setError(friendlyError((e as Error).message))
    }
  }, [search, filter])

  useEffect(() => {
    setUsers(null)
    void load()
  }, [load])

  const loadMore = async () => {
    if (!users) return
    setLoadingMore(true)
    try {
      const data = await listUsers(search, filter, users.length, PAGE_SIZE)
      setUsers([...users, ...data.users])
      setTotal(data.total)
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setLoadingMore(false)
    }
  }

  const run = async (id: string, action: () => Promise<unknown>, done: string) => {
    setBusyId(id)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(done)
      await load()
    } catch (e) {
      setError(friendlyError((e as Error).message))
    } finally {
      setBusyId(null)
    }
  }

  const label = (u: AdminUser) => u.display_name || u.email || 'ضيف'

  const rename = (u: AdminUser) => {
    const next = window.prompt('الاسم الجديد (فارغ = بدون اسم):', u.display_name ?? '')
    if (next !== null) void run(u.id, () => setUserName(u.id, next), 'تم تغيير الاسم.')
  }

  const ban = (u: AdminUser) => {
    if (u.banned) {
      void run(u.id, () => setUserBanned(u.id, false), 'تم إلغاء الحظر.')
    } else if (window.confirm(`حظر "${label(u)}"؟ سيتم تسجيل خروجه ولن يقدر يدخل.`)) {
      void run(u.id, () => setUserBanned(u.id, true), 'تم الحظر.')
    }
  }

  const remove = (u: AdminUser) => {
    const typed = window.prompt(
      `حذف "${label(u)}" نهائيًا؟\nسيتم حذف حسابه وكل تقدّمه واقتراحاته. لا يمكن التراجع.\nاكتب كلمة: حذف`,
      '',
    )
    if (typed?.trim() === 'حذف') void run(u.id, () => deleteUser(u.id), 'تم حذف اللاعب.')
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    setSearch(searchInput.trim())
  }

  return (
    <section>
      <form className="admin-row admin-toolbar" onSubmit={submitSearch}>
        <input
          placeholder="بحث بالبريد أو الاسم أو المعرّف"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="admin-btn">بحث</button>
      </form>
      <div className="admin-tabs admin-tabs--small">
        {FILTERS.map((f) => (
          <button key={f.id} className={filter === f.id ? 'is-active' : ''} onClick={() => setFilter(f.id)}>{f.label}</button>
        ))}
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-notice">{notice}</p>}
      {users === null && !error && <p className="admin-hint">جارٍ التحميل...</p>}
      {users && <p className="admin-meta">العدد: {total}</p>}
      {users?.length === 0 && <p className="admin-hint">لا يوجد لاعبون.</p>}

      {users?.map((u) => (
        <article className="admin-card" key={u.id}>
          <header className="admin-card__head">
            <strong>{u.display_name || (u.is_anonymous ? 'ضيف' : 'بدون اسم')}</strong>
            <span>
              {u.is_admin && <span className="admin-badge admin-badge--on">أدمن</span>}{' '}
              {u.banned && <span className="admin-badge admin-badge--bad">محظور</span>}{' '}
              <span className="admin-badge">{methodLabel(u)}</span>
            </span>
          </header>
          {u.email && <p className="admin-meta" dir="ltr">{u.email}</p>}
          <p className="admin-meta">
            لعب: {u.games_played} · فاز: {u.wins} · انضم: {formatDate(u.created_at)} · آخر نشاط: {formatDate(u.last_seen)}
          </p>
          <p className="admin-meta admin-id" dir="ltr">{u.id}</p>
          <div className="admin-actions">
            <button className="admin-btn" disabled={busyId === u.id} onClick={() => rename(u)}>تعديل الاسم</button>
            <button className="admin-btn" disabled={busyId === u.id} onClick={() => void run(u.id, () => resetUserHearts(u.id), 'تمت إعادة القلوب.')}>إعادة القلوب</button>
            {!u.is_admin && (
              <>
                <button className="admin-btn" disabled={busyId === u.id} onClick={() => ban(u)}>{u.banned ? 'إلغاء الحظر' : 'حظر'}</button>
                <button className="admin-btn admin-btn--red" disabled={busyId === u.id} onClick={() => remove(u)}>حذف</button>
              </>
            )}
          </div>
        </article>
      ))}

      {users && users.length < total && (
        <button className="admin-btn" disabled={loadingMore} onClick={() => void loadMore()}>
          {loadingMore ? '...' : `تحميل المزيد (${users.length}/${total})`}
        </button>
      )}
    </section>
  )
}
