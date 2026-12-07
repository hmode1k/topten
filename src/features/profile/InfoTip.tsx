import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

type InfoTipProps = {
  /** The section this explains (used for the button's spoken label). */
  title: string
  text: string
}

/** A small "i" button; tapping it shows a short explanation in a bubble above it. */
function InfoTip({ title, text }: InfoTipProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLSpanElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const bubbleRef = useRef<HTMLSpanElement>(null)
  const bubbleId = useId()

  // Keep the bubble inside the screen and point its arrow at the button.
  useLayoutEffect(() => {
    if (!open) return
    const bubble = bubbleRef.current
    const button = buttonRef.current
    if (!bubble || !button) return
    bubble.style.transform = ''
    const rect = bubble.getBoundingClientRect()
    const viewportWidth = document.documentElement.clientWidth
    const margin = 8
    let shift = 0
    if (rect.left < margin) shift = margin - rect.left
    else if (rect.right > viewportWidth - margin) shift = viewportWidth - margin - rect.right
    bubble.style.transform = `translateX(${shift}px)`
    const buttonRect = button.getBoundingClientRect()
    bubble.style.setProperty('--arrow-x', `${buttonRect.left + buttonRect.width / 2 - (rect.left + shift)}px`)
  }, [open])

  // Close by tapping anywhere else or pressing Escape.
  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <span className="info-tip" ref={wrapRef}>
      <button
        aria-describedby={open ? bubbleId : undefined}
        aria-expanded={open}
        aria-label={`شرح: ${title}`}
        className="info-tip__button"
        onClick={() => setOpen((value) => !value)}
        ref={buttonRef}
        type="button"
      >
        i
      </button>
      {open && (
        <span className="info-tip__bubble" id={bubbleId} ref={bubbleRef} role="note">
          {text}
        </span>
      )}
    </span>
  )
}

/** A section title with its explanation button next to it. */
export function HeadingWithInfo({ title, text }: InfoTipProps) {
  return (
    <div className="info-row">
      <h2 className="profile-panel__title">{title}</h2>
      <InfoTip text={text} title={title} />
    </div>
  )
}

export default InfoTip
