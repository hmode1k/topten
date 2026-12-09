import { useCallback, useEffect, useRef, useState } from 'react'
import { CAPTCHA_ERROR_MESSAGE, CAPTCHA_SITE_KEY, loadTurnstile } from './captcha'

export type CaptchaStatus = 'off' | 'loading' | 'ready'

const WIDGET_WIDTH = 300
const WIDGET_HEIGHT = 65
// Shown a little smaller than Cloudflare's normal size so it does not dominate the dialog.
const MAX_SCALE = 0.8
// The "this is taking long" notice only appears if the check is still not done after this long, or the script
// could not be loaded this many times in a row (about nine seconds).
const STALL_AFTER_MS = 20000
const MAX_LOAD_FAILURES = 3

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
  const [status, setStatus] = useState<CaptchaStatus>(CAPTCHA_SITE_KEY && key ? 'loading' : 'off')
  const [stalled, setStalled] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const failures = useRef(0)
  const retryTimer = useRef(0)
  const startRef = useRef<(() => void) | null>(null)

  // Only while a check is waiting: if it takes far too long, say so (once it succeeds the notice goes away).
  useEffect(() => {
    if (status !== 'loading') {
      setStalled(false)
      return
    }
    const timer = window.setTimeout(() => setStalled(true), STALL_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [status, key, attempt])

  useEffect(() => {
    if (!CAPTCHA_SITE_KEY || !key) {
      setStatus('off')
      return
    }
    let cancelled = false
    setToken(null)
    setStatus('loading')

    failures.current = 0
    // If the script cannot load yet (slow or dropped connection) just try again quietly; Cloudflare's own widget
    // shows its own messages ("taking too long", errors with a retry) once it is on screen.
    const start = () => {
      loadTurnstile()
      .then((api) => {
        failures.current = 0
        const slot = slotRef.current
        if (cancelled || !slot) return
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
        failures.current += 1
        if (failures.current >= MAX_LOAD_FAILURES) setStalled(true)
        retryTimer.current = window.setTimeout(start, 3000)
      })
    }
    startRef.current = start
    start()

    return () => {
      cancelled = true
      window.clearTimeout(retryTimer.current)
      startRef.current = null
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

  /** Starts the check again (used by the "taking long" notice). */
  const retry = useCallback(() => {
    failures.current = 0
    setStalled(false)
    setToken(null)
    setStatus('loading')
    setAttempt((value) => value + 1)
    if (widgetId.current) {
      window.turnstile?.reset(widgetId.current)
    } else {
      window.clearTimeout(retryTimer.current)
      startRef.current?.()
    }
  }, [])

  return { slotRef, status, stalled, token, consume, retry, errorMessage: CAPTCHA_ERROR_MESSAGE }
}
