import { useEffect, useMemo, useState } from 'react'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { fetchDailyCalendar, type DailyCalendar } from './api'
import DayCell, { dayDescription } from './DayCell'
import './profile.css'

type DailyCalendarDialogProps = {
  /** The public number of the player (null: the signed-in player). */
  publicId: number | null
  /** Today's Damascus date (YYYY-MM-DD). */
  today: string
  onClose: () => void
}

const WEEKDAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] // Saturday first, as the week starts in Syria

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Dates are plain YYYY-MM-DD texts and are worked out in UTC so the time zone of the phone never shifts a day. */
function toIso(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

function monthStart(iso: string): Date {
  return new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1))
}

function addMonths(date: Date, count: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1))
}

/** A whole month, going back as far as the player's first game: the daily results and the title of each day's challenge. */
function DailyCalendarDialog({ publicId, today, onClose }: DailyCalendarDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const currentMonth = useMemo(() => monthStart(today), [today])
  const [month, setMonth] = useState(currentMonth)
  const [calendar, setCalendar] = useState<DailyCalendar | null>(null)
  const [firstPlay, setFirstPlay] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)

  const lastDay = toIso(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)))
  const firstDay = toIso(month)

  useEffect(() => {
    let current = true
    setCalendar(null)
    setError('')
    setSelected(null)
    fetchDailyCalendar(firstDay, lastDay, publicId)
      .then((result) => {
        if (!current) return
        setCalendar(result)
        if (result) setFirstPlay(result.firstPlayDate)
      })
      .catch((loadError: unknown) => {
        console.error('Could not load the daily calendar:', loadError)
        if (current) setError('تعذّر تحميل التقويم.')
      })
    return () => { current = false }
  }, [firstDay, lastDay, publicId, reloadKey])

  // Blank cells before the 1st so the weekdays line up (Saturday is the first column).
  const leading = (month.getUTCDay() + 1) % 7
  const monthName = new Intl.DateTimeFormat('ar-SY', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month)
  const earliestMonth = firstPlay ? monthStart(firstPlay) : currentMonth
  const canGoBack = month.getTime() > earliestMonth.getTime()
  const canGoForward = month.getTime() < currentMonth.getTime()
  const selectedDay = calendar?.days.find((day) => day.date === selected) ?? null

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="daily-calendar-title"
        aria-modal="true"
        className="auth-dialog daily-calendar"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <h2 className="daily-calendar__title" id="daily-calendar-title">التحدي اليومي</h2>
        <div className="daily-calendar__nav">
          <button aria-label="الشهر السابق" disabled={!canGoBack} onClick={() => setMonth(addMonths(month, -1))} type="button">›</button>
          <span aria-live="polite">{monthName}</span>
          <button aria-label="الشهر التالي" disabled={!canGoForward} onClick={() => setMonth(addMonths(month, 1))} type="button">‹</button>
        </div>

        <div aria-hidden="true" className="daily-calendar__weekdays">
          {WEEKDAYS.map((name) => <span key={name}>{name}</span>)}
        </div>

        {error ? (
          <div className="daily-calendar__note" role="alert">
            <p>{error}</p>
            <button className="text-button" onClick={() => setReloadKey((key) => key + 1)} type="button">إعادة المحاولة</button>
          </div>
        ) : !calendar ? (
          <p className="daily-calendar__note">لحظة…</p>
        ) : (
          <ol className="profile-roadmap daily-calendar__grid">
            {Array.from({ length: leading }, (_, index) => <li aria-hidden="true" key={`blank-${index}`} />)}
            {calendar.days.map((day) => (
              <DayCell day={day} key={day.date} onSelect={setSelected} selected={selected === day.date} />
            ))}
          </ol>
        )}

        <p className="daily-calendar__caption" role="status">
          {selectedDay ? dayDescription(selectedDay) : 'اضغط على يوم لرؤية عنوان تحدّيه.'}
        </p>
        <button className="auth-secondary" onClick={onClose} type="button">إغلاق</button>
      </section>
    </div>
  )
}

export default DailyCalendarDialog
