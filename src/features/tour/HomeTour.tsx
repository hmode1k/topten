import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from '../../lib/useDialogFocus'
import { TOUR_STEPS } from './tourSteps'
import './tour.css'

type HomeTourProps = {
  onClose: () => void
}

// A rectangle in screen coordinates.
type Box = { top: number; left: number; width: number; height: number }

type CardPlace = {
  top: number
  left: number
  /** Where the little arrow points at, measured from the card's left edge; null when the card is centred. */
  arrow: number | null
  side: 'below' | 'above' | 'center'
}

const SPOT_PADDING = 6   // the highlight is a little bigger than the element
const CARD_GAP = 14      // space between the highlight and the card
const EDGE = 12          // the card never gets closer than this to the screen edge

function findTarget(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-tour="${name}"]`)
}

function readBox(element: HTMLElement): Box | null {
  const rect = element.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  return {
    top: rect.top - SPOT_PADDING,
    left: rect.left - SPOT_PADDING,
    width: rect.width + SPOT_PADDING * 2,
    height: rect.height + SPOT_PADDING * 2,
  }
}

function sameBox(a: Box | null, b: Box | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function HomeTour({ onClose }: HomeTourProps) {
  const [index, setIndex] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const [place, setPlace] = useState<CardPlace | null>(null)
  const [viewKey, setViewKey] = useState('')
  const direction = useRef<1 | -1>(1)
  const cardRef = useDialogFocus<HTMLDivElement>()

  const step = TOUR_STEPS[index]
  const isLast = index === TOUR_STEPS.length - 1
  const target = step.target

  function goNext() {
    if (isLast) { onClose(); return }
    direction.current = 1
    setIndex(index + 1)
  }

  function goBack() {
    if (index === 0) return
    direction.current = -1
    setIndex(index - 1)
  }

  // A step whose element is not on the page (for example a button that only some players have) is skipped.
  useEffect(() => {
    if (!target || findTarget(target)) return
    if (direction.current === 1) {
      if (index === TOUR_STEPS.length - 1) onClose()
      else setIndex(index + 1)
    } else if (index > 0) {
      setIndex(index - 1)
    }
  }, [index, target, onClose])

  // Follow the highlighted element: measure it now, and again when the screen is resized or the page moves it.
  useLayoutEffect(() => {
    function refresh() {
      const element = target ? findTarget(target) : null
      const next = element ? readBox(element) : null
      setBox((current) => (sameBox(current, next) ? current : next))
      setViewKey(`${window.innerWidth}x${window.innerHeight}`)
    }
    refresh()
    window.addEventListener('resize', refresh)
    const timer = window.setInterval(refresh, 300)
    return () => {
      window.removeEventListener('resize', refresh)
      window.clearInterval(timer)
    }
  }, [target])

  // Put the card next to the highlight: below it when there is room, otherwise above, never off the screen.
  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    const width = card.offsetWidth
    const height = card.offsetHeight
    const viewWidth = window.innerWidth
    const viewHeight = window.innerHeight

    if (!box) {
      setPlace({
        top: clamp((viewHeight - height) / 2, EDGE, viewHeight - height - EDGE),
        left: clamp((viewWidth - width) / 2, EDGE, viewWidth - width - EDGE),
        arrow: null,
        side: 'center',
      })
      return
    }

    const spaceBelow = viewHeight - (box.top + box.height) - EDGE
    const spaceAbove = box.top - EDGE
    const side = spaceBelow >= height + CARD_GAP || spaceBelow >= spaceAbove ? 'below' : 'above'
    const top = side === 'below' ? box.top + box.height + CARD_GAP : box.top - CARD_GAP - height
    const centerX = box.left + box.width / 2
    const left = clamp(centerX - width / 2, EDGE, viewWidth - width - EDGE)
    setPlace({
      top: clamp(top, EDGE, viewHeight - height - EDGE),
      left,
      arrow: clamp(centerX - left, 22, width - 22),
      side,
    })
  }, [box, index, viewKey, cardRef])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
    }
  }

  // Drawn straight into the page body, so no parent element can cut off or move the full-screen dimming.
  return createPortal(
    <div className="tour-root">
      {box ? (
        <div
          aria-hidden="true"
          className="tour-spot"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ) : (
        <div aria-hidden="true" className="tour-dim" />
      )}
      <div
        aria-describedby="tour-text"
        aria-labelledby="tour-title"
        aria-modal="true"
        className={`tour-card tour-card--${place?.side ?? 'center'}`}
        dir="rtl"
        lang="ar"
        onKeyDown={handleKeyDown}
        ref={cardRef}
        role="dialog"
        style={place ? { top: place.top, left: place.left } : { visibility: 'hidden' }}
      >
        {place && place.arrow !== null && (
          <span aria-hidden="true" className="tour-card__arrow" style={{ left: place.arrow }} />
        )}
        <div className="tour-card__top">
          <span className="tour-card__count">
            {(index + 1).toLocaleString('ar-EG')} من {TOUR_STEPS.length.toLocaleString('ar-EG')}
          </span>
          {!isLast && (
            <button className="tour-card__skip" onClick={onClose} type="button">
              تخطّي
            </button>
          )}
        </div>
        <h2 className="tour-card__title" id="tour-title">{step.title}</h2>
        <p className="tour-card__text" id="tour-text">{step.text}</p>
        <div className="tour-card__dots" aria-hidden="true">
          {TOUR_STEPS.map((item, position) => (
            <span className={position === index ? 'is-active' : undefined} key={item.id} />
          ))}
        </div>
        <div className="tour-card__buttons">
          <button className="tour-card__next" onClick={goNext} type="button">
            {isLast ? 'فهمت' : 'التالي'}
          </button>
          {index > 0 && (
            <button className="tour-card__back" onClick={goBack} type="button">
              السابق
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default HomeTour
