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

/**
 * Gets a fresh one-time token (they cannot be reused, so ask again for every request).
 * Returns undefined when Turnstile is not set up. The widget only appears if Cloudflare needs the player to tap it.
 */
export async function getCaptchaToken(): Promise<string | undefined> {
  if (!CAPTCHA_SITE_KEY) return undefined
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
    const done = () => {
      if (widgetId) api.remove(widgetId)
      container.remove()
    }
    widgetId = api.render(container, {
      sitekey: CAPTCHA_SITE_KEY,
      appearance: 'interaction-only',
      callback: (token: string) => { done(); resolve(token) },
      'error-callback': () => { done(); reject(new Error(CAPTCHA_ERROR_MESSAGE)) },
      'timeout-callback': () => { done(); reject(new Error(CAPTCHA_ERROR_MESSAGE)) },
    })
  })
}
