import { formatDailyDate } from '../games/data'
import type { DayStatus, RoadmapDay } from './overview'
import { CrossIcon, MissedIcon, TickIcon } from './ProfileIcons'

const STATUS_TEXT: Record<DayStatus, string> = {
  won: 'فاز',
  lost: 'خسر',
  missed: 'لم يلعب',
  today: 'اليوم',
  before: 'قبل أول لعبة',
  future: 'لم يحن بعد',
}

export function dayIcon(status: DayStatus) {
  if (status === 'won') return <TickIcon size={22} />
  if (status === 'lost') return <CrossIcon size={22} />
  if (status === 'missed') return <MissedIcon size={22} />
  return null
}

/** "٣ ديسمبر · عنوان التحدي": the text for hovering over a day, or the line shown under the grid when a day is tapped. */
export function dayDescription(day: RoadmapDay): string {
  const date = formatDailyDate(day.date)
  if (day.status === 'future') return `${date} · ${STATUS_TEXT.future}`
  return `${date} · ${day.title ?? 'لا يوجد تحدٍّ يومي'}`
}

type DayCellProps = {
  day: RoadmapDay
  selected: boolean
  onSelect: (date: string) => void
  /** Wording for the result (differs between your own profile and a public one). */
  labels?: Partial<Record<DayStatus, string>>
}

/** One day of the roadmap or the calendar: the result icon and the day of the month. Hover shows the title, tap selects it. */
function DayCell({ day, selected, onSelect, labels }: DayCellProps) {
  const text = { ...STATUS_TEXT, ...labels }[day.status]
  return (
    <li>
      <button
        aria-pressed={selected}
        className={`profile-roadmap__day profile-roadmap__day--${day.status}${selected ? ' is-selected' : ''}`}
        onClick={() => onSelect(day.date)}
        title={dayDescription(day)}
        type="button"
      >
        <span className="profile-roadmap__mark">{dayIcon(day.status)}</span>
        <span className="profile-roadmap__date">{day.dayOfMonth}</span>
        <span className="sr-only">{text}. {dayDescription(day)}</span>
      </button>
    </li>
  )
}

export default DayCell
