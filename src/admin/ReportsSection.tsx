import { useCallback, useEffect, useState } from 'react'
import { listReports, reportScreenshotUrl, setReportStatus, type AdminReport } from './api'

const STATUS_TABS = [
  { id: 'new', label: 'جديدة' },
  { id: 'done', label: 'تمت معالجتها' },
]
const KIND_LABEL: Record<AdminReport['kind'], string> = {
  wrong_answer: 'إجابة خاطئة',
  bug: 'مشكلة تقنية',
  account: 'الحساب',
  other: 'أخرى',
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('ar-SY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Damascus' })
}

export default function ReportsSection() {
  const [status, setStatus] = useState('new')
  const [items, setItems] = useState<AdminReport[] | null>(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  // Screenshot links are made on demand (they expire after 10 minutes).
  const [shots, setShots] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setError('')
    try {
      setItems(await listReports(status))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [status])

  useEffect(() => {
    setItems(null)
    void load()
  }, [load])

  async function toggle(report: AdminReport) {
    setBusyId(report.id)
    setError('')
    try {
      await setReportStatus(report.id, report.status === 'new' ? 'done' : 'new')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  async function showShot(report: AdminReport) {
    if (!report.screenshot_path) return
    try {
      const url = await reportScreenshotUrl(report.screenshot_path)
      setShots((current) => ({ ...current, [report.id]: url }))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <section>
      <div className="admin-tabs admin-tabs--small">
        {STATUS_TABS.map((t) => (
          <button key={t.id} className={status === t.id ? 'is-active' : ''} onClick={() => setStatus(t.id)}>{t.label}</button>
        ))}
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {items === null && !error && <p className="admin-hint">جارٍ التحميل...</p>}
      {items?.length === 0 && <p className="admin-hint">لا توجد بلاغات هنا.</p>}

      {items?.map((r) => (
        <article className="admin-card" key={r.id}>
          <header className="admin-card__head">
            <strong>{r.title}</strong>
            <span className="admin-badge">{KIND_LABEL[r.kind]}</span>
          </header>
          <p className="admin-meta">
            من: <b>{r.author_name ?? (r.is_guest ? 'زائر' : 'مجهول')}</b>{r.is_guest && ' (زائر)'} · {formatTime(r.created_at)}
          </p>
          <p style={{ whiteSpace: 'pre-wrap' }}>{r.message}</p>
          <p className="admin-meta">
            البريد: {r.contact_email ? <a href={`mailto:${r.contact_email}`} dir="ltr">{r.contact_email}</a> : 'لم يترك بريداً'}
            {r.page && <> · الصفحة: <span dir="ltr">{r.page}</span></>}
          </p>
          {r.user_agent && <p className="admin-meta" dir="ltr">{r.user_agent}</p>}
          {r.screenshot_path && (
            shots[r.id]
              ? <a href={shots[r.id]} target="_blank" rel="noopener"><img alt="صورة المشكلة" src={shots[r.id]} style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 8 }} /></a>
              : <button className="admin-btn" onClick={() => void showShot(r)} type="button">عرض الصورة</button>
          )}
          <p>
            <button className={`admin-btn${r.status === 'new' ? ' admin-btn--green' : ''}`} disabled={busyId === r.id} onClick={() => void toggle(r)} type="button">
              {r.status === 'new' ? 'تمت المعالجة' : 'إعادة فتح'}
            </button>
          </p>
        </article>
      ))}
    </section>
  )
}
