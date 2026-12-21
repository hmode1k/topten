// Playgama Ad (SDK v0.3): the network the game uses for rewarded video. The SDK draws the ad on top of the page by
// itself; the page only asks for it and listens for the events below.

export const PLAYGAMA_CLID = 'p_e417ff54-8b1f-4fcc-a390-5f16bad13f05'
export const PLAYGAMA_SCRIPT = `https://playgama.com/ads/v0.3.js?clid=${PLAYGAMA_CLID}`

export type PgBanner = {
  addEventListener: (event: string, callback: (...args: unknown[]) => void) => void
  show: () => void | Promise<void>
}

type PgAds = {
  init: (options?: { gameId?: string }) => Promise<void>
  requestOutOfPageAd: (type: string) => Promise<PgBanner>
}

type PgWindow = Window & { pgAds?: PgAds; pgAdsCallbacks?: Array<() => void> }

let sdkPromise: Promise<PgAds> | null = null

/** Loads Playgama's script once and calls init() once. A failed load can be tried again. */
export function loadPlaygama(): Promise<PgAds> {
  if (sdkPromise) return sdkPromise
  sdkPromise = new Promise<PgAds>((resolve, reject) => {
    const win = window as PgWindow
    const script = document.createElement('script')
    script.src = PLAYGAMA_SCRIPT
    script.async = true
    script.onerror = () => reject(new Error('Playgama script blocked or failed to load'))
    script.onload = () => {
      const start = () => {
        const sdk = win.pgAds
        if (!sdk) { reject(new Error('Playgama script loaded but window.pgAds is missing')); return }
        sdk.init().then(() => resolve(sdk), reject)
      }
      if (win.pgAds) start()
      else (win.pgAdsCallbacks = win.pgAdsCallbacks ?? []).push(start)
    }
    document.head.appendChild(script)
  })
  sdkPromise.catch(() => { sdkPromise = null })
  return sdkPromise
}
