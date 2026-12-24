// Visit counting with Vercel Web Analytics (cookie-free, no personal data, no consent banner needed).
// This is the same script the `@vercel/analytics` package injects, loaded directly so the app needs no new dependency.
// It only exists on Vercel (production), so nothing is loaded while developing. Turn it on in the Vercel dashboard:
// Project > Analytics > Enable. The admin page is not counted.
declare global {
  interface Window {
    va?: (...args: unknown[]) => void
    vaq?: unknown[][]
  }
}

export function startAnalytics(): void {
  if (!import.meta.env.PROD) return
  if (document.querySelector('script[data-sdkn="vercel-analytics"]')) return
  if (!window.va) {
    window.va = (...args: unknown[]) => {
      ;(window.vaq = window.vaq || []).push(args)
    }
  }
  const script = document.createElement('script')
  script.src = '/_vercel/insights/script.js'
  script.defer = true
  script.dataset.sdkn = 'vercel-analytics'
  // If it is blocked (ad blocker) or missing (analytics not enabled yet) the game simply carries on.
  script.onerror = () => { script.remove() }
  document.head.appendChild(script)
}
