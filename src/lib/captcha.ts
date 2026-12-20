// Cloudflare Turnstile, used for guest sign-in and the email sign-in / sign-up / reset requests.
// Supabase checks the token (Authentication, Attack Protection). The site key is public; the secret key
// lives only in the Supabase dashboard. Without a site key (not set up yet) no token is requested.

export const CAPTCHA_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
export const CAPTCHA_ERROR_MESSAGE = 'تعذّر التحقق من أنك لست روبوتاً. أعد المحاولة.'

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  remove: (widgetId: string) => void
  reset: (widgetId: string) => void
}

declare global {
  interface Window { turnstile?: TurnstileApi }
}

let scriptPromise: Promise<TurnstileApi> | null = null

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')))
    script.onerror = () => { scriptPromise = null; reject(new Error('turnstile failed to load')) }
    document.head.appendChild(script)
  })
  return scriptPromise
}

const HIDDEN_TIMEOUT_MS = 12_000
const VISIBLE_TIMEOUT_MS = 90_000

/**
 * Gets a fresh one-time token (they cannot be reused, so ask again for every request).
 * Returns undefined when Turnstile is not set up. By default the widget stays hidden unless Cloudflare needs the
 * player to tap it; with `visible` it is always shown (the fallback when the hidden check does not answer).
 * Gives up with an error instead of waiting forever.
 */
export async function getCaptchaToken(options: { visible?: boolean } = {}): Promise<string | undefined> {
  if (!CAPTCHA_SITE_KEY) return undefined
  const visible = options.visible === true
  let api: TurnstileApi
  try {
    api = await loadTurnstile()
  } catch {
    throw new Error(CAPTCHA_ERROR_MESSAGE)
  }

  const container = document.createElement('div')
  container.className = 'captcha-box'
  document.body.appendChild(container)

  return new Promise<string>((resolve, reject) => {
    let widgetId = ''
    let settled = false
    const finish = (action: () => void) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      if (widgetId) api.remove(widgetId)
      container.remove()
      action()
    }
    const timer = window.setTimeout(
      () => finish(() => reject(new Error(`${CAPTCHA_ERROR_MESSAGE} (timeout)`))),
      visible ? VISIBLE_TIMEOUT_MS : HIDDEN_TIMEOUT_MS,
    )
    widgetId = api.render(container, {
      sitekey: CAPTCHA_SITE_KEY,
      appearance: visible ? 'always' : 'interaction-only',
      theme: 'dark',
      language: 'ar',
      callback: (token: string) => finish(() => resolve(token)),
      'error-callback': () => finish(() => reject(new Error(CAPTCHA_ERROR_MESSAGE))),
      'timeout-callback': () => finish(() => reject(new Error(CAPTCHA_ERROR_MESSAGE))),
    })
  })
}
