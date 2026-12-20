import { useCallback, useEffect, useRef, useState } from 'react'
import './adtest.css'

// A private test page for the outstream video ad tag (zone 6142426). It is not linked anywhere, is hidden from
// search engines, and has nothing to do with the game's ad flow. Delete it when the ad testing is over.
const SCRIPT_SRC = 'https://a.magsrv.com/ad-provider.js'
const ZONE_ID = '6142426'
const CHECK_AFTER_MS = 6000

type AdProviderWindow = Window & { AdProvider?: unknown[] }
type Status = 'loading-script' | 'script-failed' | 'waiting' | 'shown' | 'no-ad'

const STATUS_TEXT: Record<Status, string> = {
  'loading-script': 'جارٍ تحميل سكربت الإعلان…',
  'script-failed': 'تعذّر تحميل سكربت الإعلان (حاجب إعلانات، أو الشبكة تمنعه).',
  waiting: 'تم الطلب، بانتظار الإعلان…',
  shown: 'ظهر إعلان.',
  'no-ad': 'لم يظهر أي إعلان (لا إعلان متاح الآن، أو أن الشبكة لم تردّ).',
}

/** Loads the provider script once and reports when it is ready or blocked. */
function loadProviderScript(onLoad: () => void, onError: () => void) {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`)
  if (existing) {
    if (existing.dataset.loaded === 'true') onLoad()
    else {
      existing.addEventListener('load', onLoad, { once: true })
      existing.addEventListener('error', onError, { once: true })
    }
    return
  }
  const script = document.createElement('script')
  script.async = true
  script.type = 'application/javascript'
  script.src = SCRIPT_SRC
  script.addEventListener('load', () => { script.dataset.loaded = 'true'; onLoad() }, { once: true })
  script.addEventListener('error', onError, { once: true })
  document.head.appendChild(script)
}

/** Asks the provider to fill every unserved ad element on the page. */
function requestAd() {
  const provider = window as AdProviderWindow
  provider.AdProvider = provider.AdProvider || []
  provider.AdProvider.push({ serve: {} })
}

function AdTestPage() {
  const [round, setRound] = useState(1)
  const [status, setStatus] = useState<Status>('loading-script')
  const slotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Top Ten — Ad test'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => { meta.remove() }
  }, [])

  useEffect(() => {
    let current = true
    let timer = 0
    setStatus('loading-script')
    loadProviderScript(
      () => {
        if (!current) return
        setStatus('waiting')
        requestAd()
        timer = window.setTimeout(() => {
          if (!current) return
          // The provider fills the <ins> element; no child element after a few seconds means no ad came back.
          const filled = (slotRef.current?.querySelector('ins')?.childElementCount ?? 0) > 0
          setStatus(filled ? 'shown' : 'no-ad')
        }, CHECK_AFTER_MS)
      },
      () => { if (current) setStatus('script-failed') },
    )
    return () => { current = false; window.clearTimeout(timer) }
  }, [round])

  const refresh = useCallback(() => setRound((value) => value + 1), [])

  return (
    <main className="adtest" dir="rtl" lang="ar">
      <h1>تجربة الإعلان</h1>
      <p className="adtest__note">صفحة تجريبية خاصة، غير مرتبطة بالموقع. كل ضغطة على «إعلان جديد» تطلب إعلاناً جديداً.</p>

      <div className="adtest__slot" ref={slotRef}>
        {/* A new element for every round, so the provider fills a fresh one. */}
        <ins key={round} className="eas6a97888e37" data-zoneid={ZONE_ID} data-block-ad-types="0" />
      </div>

      <p aria-live="polite" className={`adtest__status adtest__status--${status}`}>{STATUS_TEXT[status]}</p>
      <p className="adtest__count">عدد الطلبات: {round}</p>

      <button className="adtest__button" onClick={refresh} type="button">إعلان جديد</button>
    </main>
  )
}

export default AdTestPage
