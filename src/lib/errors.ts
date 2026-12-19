export const NETWORK_ERROR_MESSAGE = 'تعذّر الاتصال بالإنترنت. تأكد من اتصالك وجرّب مرة أخرى.'

const NETWORK_PATTERN = /failed to fetch|networkerror|network request failed|load failed|fetch failed|timed? ?out/i
const ARABIC_PATTERN = /[؀-ۿ]/

/**
 * True when the request never reached the server (offline, dropped connection, timeout). Decided from the error
 * itself: the browser's online flag is not used because it can get stuck on "offline" (for example after a VPN
 * is switched) and would turn every error into a false "no connection" message.
 */
export function isNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  return NETWORK_PATTERN.test(message)
}

/**
 * A message that is safe to show the player: a connection message when offline, our own Arabic
 * message when there is one, otherwise the fallback (raw English server text is not shown).
 */
export function friendlyError(error: unknown, fallback: string): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE
  if (error instanceof Error && ARABIC_PATTERN.test(error.message)) return error.message
  if (error) console.error(fallback, error)
  return fallback
}
