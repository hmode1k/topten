import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * For dialogs: moves keyboard focus into the dialog when it opens (onto the dialog itself, so no phone
 * keyboard pops up), keeps Tab and Shift+Tab inside it, and gives focus back to what had it when it closes.
 * Put the returned ref on the dialog element. Nothing changes visually.
 */
export function useDialogFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null

    dialog.tabIndex = -1
    dialog.style.outline = 'none'
    // A child that already took focus (for example with autoFocus) keeps it.
    if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true })

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !dialog) return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((item) => !item.hasAttribute('disabled') && item.getClientRects().length > 0)
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    dialog.addEventListener('keydown', handleKeyDown)
    return () => {
      dialog.removeEventListener('keydown', handleKeyDown)
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }, [])

  return ref
}
