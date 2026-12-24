import { useCallback, useEffect, useRef, useState } from 'react'
import { CAPTCHA_ERROR_MESSAGE, CAPTCHA_SITE_KEY, loadTurnstile } from './captcha'

export type CaptchaStatus = 'off' | 'loading' | 'ready'

const WIDGET_WIDTH = 300
const WIDGET_HEIGHT = 65
// Shown a little smaller than Cloudflare's normal size so it does not dominate the dialog.
const MAX_SCALE = 0.8

/**
 * A Turnstile check that stays visible in the page (put `slotRef` on an empty div where it should appear, for example
 * above the submit button). It checks in the background as soon as it appears, so the token is usually ready by the
 * time the player taps the button. `key` says which check is showing: pass an empty string to show none; when it
 * changes the check starts again. Tokens work once, so call `consume()` for each request: it returns the token and
 * starts a new check. Without a site key (Turnstile not set up) the status is "off" and no token is needed.
 */
export function useCaptcha(key: string) {
  const slotRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef('')
  const [token, setToken] = useState<string | null>(null)
  const [state, setStatus] = useState<CaptchaStatus>(CAPTCHA_SITE_KEY && key ? 'loading' : 'off')
  // Derived from the key as well, so that in the very render where a check appears (the key changes from empty to
  // something) the status is already "loading" and the screen draws the empty box the widget needs. With only the
  // state, that render still said "off", the box was missing when the widget tried to start, and it never showed.
  const status: CaptchaStatus = !CAPTCHA_SITE_KEY || !key ? 'off' : state === 'off' ? 'loading' : state
  const retryTimer = useRef(0)

  useEffect(() => {
    if (!CAPTCHA_SITE_KEY || !key) {
      setStatus('off')
      return
    }
    let cancelled = false
    setToken(null)
    setStatus('loading')

    // If the script cannot load yet (slow or dropped connection) just try again quietly; Cloudflare's own widget
    // shows its own messages ("taking too long", errors with a retry) once it is on screen.
    const start = () => {
      loadTurnstile()
      .then((api) => {
        if (cancelled) return
        const slot = slotRef.current
        if (!slot) {
          // The box is not on the page yet: look again in a moment instead of giving up with a check that never shows.
          retryTimer.current = window.setTimeout(start, 100)
          return
        }
        // The widget is 300 px wide; it is shown smaller, and smaller still on a narrow dialog so it never overflows.
        const scale = Math.min(MAX_SCALE, slot.clientWidth / WIDGET_WIDTH || MAX_SCALE)
        slot.style.height = `${Math.round(WIDGET_HEIGHT * scale)}px`
        const inner = document.createElement('div')
        inner.style.transformOrigin = 'top center'
        inner.style.transform = scale < 1 ? `scale(${scale})` : ''
        slot.replaceChildren(inner)

        widgetId.current = api.render(inner, {
          sitekey: CAPTCHA_SITE_KEY,
          theme: 'dark',
          language: 'ar',
          callback: (value: string) => { setToken(value); setStatus('ready') },
          'expired-callback': () => { setToken(null); setStatus('loading'); api.reset(widgetId.current) },
          'timeout-callback': () => { setToken(null); setStatus('loading'); api.reset(widgetId.current) },
          // Cloudflare's widget shows the error and its own retry link; the buttons just keep waiting.
          'error-callback': () => { setToken(null); setStatus('loading') },
        })
      })
      .catch(() => {
        if (cancelled) return
        retryTimer.current = window.setTimeout(start, 3000)
      })
    }
    start()

    return () => {
      cancelled = true
      window.clearTimeout(retryTimer.current)
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
      widgetId.current = ''
      slotRef.current?.replaceChildren()
    }
  }, [key])

  /** Returns the token for one request and starts a new check. Undefined when Turnstile is not set up or not ready. */
  const consume = useCallback((): string | undefined => {
    if (!CAPTCHA_SITE_KEY) return undefined
    const current = token ?? undefined
    setToken(null)
    setStatus('loading')
    if (widgetId.current) window.turnstile?.reset(widgetId.current)
    return current
  }, [token])

  return { slotRef, status, token, consume, errorMessage: CAPTCHA_ERROR_MESSAGE }
}
