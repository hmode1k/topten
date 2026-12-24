import { useEffect, useState, type FormEvent } from 'react'
import { friendlyError } from '../../lib/errors'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { changeDisplayName, fetchNameChangeStatus, type NameChangeStatus } from './api'

const MIN_LENGTH = 2
const MAX_LENGTH = 20

const ERROR_MESSAGES: Record<string, string> = {
  'The name must be 2 to 20 characters.': 'يجب أن يتكون الاسم من 2 إلى 20 حرفاً.',
  'The name has invalid characters.': 'الاسم يحتوي على رموز غير مسموحة.',
  'That is already your name.': 'هذا هو اسمك الحالي بالفعل.',
  'You can change your name again later.': 'لا يمكنك تغيير اسمك الآن. انتظر انتهاء المدة.',
  'An account is required.': 'تحتاج إلى حساب لتغيير الاسم.',
  'That name is not allowed.': 'هذا الاسم غير متاح، اختر اسماً آخر.',
}

function daysLeft(nextChangeAt: string): number {
  return Math.max(1, Math.ceil((new Date(nextChangeAt).getTime() - Date.now()) / 86_400_000))
}

type NameDialogProps = {
  currentName: string
  onClose: () => void
}

/** A small window to change the player's name (allowed once every 14 days; the server enforces it). */
function NameDialog({ currentName, onClose }: NameDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const [status, setStatus] = useState<NameChangeStatus | null>(null)
  const [statusFailed, setStatusFailed] = useState(false)
  const [name, setName] = useState(currentName)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    fetchNameChangeStatus()
      .then((result) => { if (current) setStatus(result) })
      .catch(() => { if (current) setStatusFailed(true) })
    return () => { current = false }
  }, [])

  const locked = status !== null && !status.can_change
  const trimmed = name.trim()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || locked) return
    if (trimmed.length < MIN_LENGTH || trimmed.length > MAX_LENGTH) {
      setError(ERROR_MESSAGES['The name must be 2 to 20 characters.'])
      return
    }
    setSaving(true)
    setError('')
    try {
      await changeDisplayName(trimmed)
      onClose()
    } catch (caught) {
      const message = caught instanceof Error ? ERROR_MESSAGES[caught.message] : undefined
      setError(message ?? friendlyError(caught, 'تعذّر تغيير الاسم. جرّب مرة أخرى.'))
      setSaving(false)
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
        aria-labelledby="name-dialog-title"
        aria-modal="true"
        className="name-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <button aria-label="إغلاق" className="name-dialog__close" onClick={onClose} type="button">×</button>
        <h2 id="name-dialog-title">تغيير الاسم</h2>
        <p className="name-dialog__note">يمكنك تغيير اسمك مرة واحدة كل ١٤ يوماً.</p>

        {statusFailed && <p className="name-dialog__error" role="alert">تعذّر التحقق من حالة الاسم. جرّب مرة أخرى.</p>}
        {locked && status?.next_change_at && (
          <p className="name-dialog__locked" role="status">
            يمكنك تغيير اسمك مجدداً بعد {daysLeft(status.next_change_at)} يوم.
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="name-dialog-input">الاسم الجديد</label>
          <input
            autoComplete="off"
            className="name-dialog__input"
            disabled={locked || saving}
            id="name-dialog-input"
            maxLength={MAX_LENGTH}
            onChange={(event) => setName(event.target.value)}
            placeholder="من 2 إلى 20 حرفاً"
            type="text"
            value={name}
          />
          {error && <p className="name-dialog__error" role="alert">{error}</p>}
          <button
            className="pixel-button pixel-button--play name-dialog__save"
            disabled={locked || saving || status === null}
            type="submit"
          >
            {saving ? 'لحظة…' : 'حفظ'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default NameDialog
