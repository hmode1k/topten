import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { friendlyError } from '../../lib/errors'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { MAX_SCREENSHOT_BYTES, REPORT_KINDS, SCREENSHOT_TYPES, submitReport, type ReportKind } from './api'
import './reports.css'

type ReportDialogProps = {
  onClose: () => void
}

/** "Report a problem": a type, a headline, an explanation, an optional screenshot and (for guests) an optional email. */
function ReportDialog({ onClose }: ReportDialogProps) {
  const { user } = useAuth()
  const dialogRef = useDialogFocus<HTMLElement>()
  const isGuest = !user || user.is_anonymous === true
  const accountEmail = !isGuest ? user?.email ?? '' : ''
  const [kind, setKind] = useState<ReportKind>('bug')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  // A small preview of the chosen screenshot; the temporary address is released when it changes or the dialog closes.
  useEffect(() => {
    if (!screenshot) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(screenshot)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [screenshot])

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    if (!file) return
    if (!SCREENSHOT_TYPES.includes(file.type)) {
      setError('اختر صورة بصيغة PNG أو JPG أو WebP.')
      return
    }
    if (file.size > MAX_SCREENSHOT_BYTES) {
      setError('حجم الصورة كبير. الحد الأقصى 3 ميغابايت.')
      return
    }
    setError('')
    setScreenshot(file)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      setError('تعذّر إرسال البلاغ. أعد فتح اللعبة وحاول مرة أخرى.')
      return
    }
    if (!title.trim()) {
      setError('اكتب عنواناً قصيراً للمشكلة.')
      return
    }
    if (!message.trim()) {
      setError('اشرح المشكلة بالتفصيل.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await submitReport({ kind, title: title.trim(), message: message.trim(), contactEmail: email, screenshot, userId: user.id })
      setSent(true)
    } catch (submitError) {
      setError(friendlyError(submitError, 'تعذّر إرسال البلاغ. جرّب مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="report-title"
        aria-modal="true"
        className="auth-dialog report-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <button aria-label="إغلاق" className="auth-dialog__close" onClick={onClose} type="button">×</button>
        <div className="auth-dialog__header">
          <h2 id="report-title">الإبلاغ عن مشكلة</h2>
        </div>

        {sent ? (
          <div className="auth-welcome">
            <p className="report-done">وصل بلاغك. شكراً لمساعدتك في تحسين اللعبة!</p>
            <button className="auth-primary" onClick={onClose} type="button">إغلاق</button>
          </div>
        ) : (
          <form className="auth-form report-form" onSubmit={handleSubmit}>
            <p className="report-intro">أخبرنا بما حدث وسنراجعه. كلما كان الشرح أوضح كان حلّ المشكلة أسرع.</p>

            <span className="report-label" id="report-kind-label">نوع المشكلة</span>
            <div aria-labelledby="report-kind-label" className="report-kinds" role="group">
              {REPORT_KINDS.map((item) => (
                <button
                  aria-pressed={kind === item.id}
                  className={`report-kinds__button${kind === item.id ? ' is-selected' : ''}`}
                  key={item.id}
                  onClick={() => setKind(item.id)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label htmlFor="report-title-input">العنوان</label>
            <input
              id="report-title-input"
              maxLength={100}
              onChange={(event) => { setTitle(event.target.value); setError('') }}
              placeholder="مثال: إجابة صحيحة لم تُقبل"
              required
              value={title}
            />

            <label htmlFor="report-message-input">الشرح</label>
            <textarea
              id="report-message-input"
              maxLength={1500}
              onChange={(event) => { setMessage(event.target.value); setError('') }}
              placeholder="ماذا فعلت؟ وماذا حدث؟ واسم التحدي إن وُجد."
              required
              rows={5}
              value={message}
            />

            <span className="report-label">صورة للمشكلة (اختياري)</span>
            {previewUrl && screenshot ? (
              <div className="report-shot">
                <img alt="الصورة المرفقة" src={previewUrl} />
                <button className="auth-secondary" onClick={() => setScreenshot(null)} type="button">إزالة الصورة</button>
              </div>
            ) : (
              <label className="report-file">
                <input accept={SCREENSHOT_TYPES.join(',')} onChange={handleFile} type="file" />
                <span>إرفاق صورة</span>
              </label>
            )}

            {isGuest ? (
              <>
                <label htmlFor="report-email-input">بريدك الإلكتروني (اختياري)</label>
                <input
                  autoComplete="email"
                  dir="ltr"
                  id="report-email-input"
                  maxLength={200}
                  onChange={(event) => { setEmail(event.target.value); setError('') }}
                  placeholder="لنردّ عليك إن احتجنا"
                  type="email"
                  value={email}
                />
              </>
            ) : accountEmail ? (
              <p className="report-intro">سنستخدم بريد حسابك للرد عليك: <bdi dir="ltr">{accountEmail}</bdi></p>
            ) : null}

            {error && <p aria-live="polite" className="auth-error">{error}</p>}
            <button className="auth-primary" disabled={busy} type="submit">
              {busy ? 'جارٍ الإرسال…' : 'إرسال البلاغ'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}

export default ReportDialog
