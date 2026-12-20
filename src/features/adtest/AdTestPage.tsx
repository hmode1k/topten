import { useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS } from '../ads/adConfig'
import { loadImaSdk } from '../ads/loadImaSdk'
import './adtest.css'

// A private test page for a VAST video ad tag. It uses the same Google IMA player as the game's ad window, but it
// is not linked anywhere, is hidden from search engines, and does not give any reward. Delete it when the ad
// testing is over.
const TEST_VAST_TAG = 'https://s.magsrv.com/v1/vast.php?idz=6142432'

type Phase = 'idle' | 'requesting' | 'playing' | 'completed' | 'skipped' | 'failed'

const PHASE_TEXT: Record<Phase, string> = {
  idle: 'اضغط «إعلان جديد» لطلب إعلان.',
  requesting: 'تم الطلب، بانتظار الإعلان…',
  playing: 'الإعلان يعمل.',
  completed: 'انتهى الإعلان.',
  skipped: 'تم تخطي الإعلان.',
  failed: 'لم يعمل أي إعلان (التفاصيل في السجل).',
}

/** What IMA can tell us about the ad that was loaded. */
type AdInfo = {
  getTitle?: () => string
  getAdvertiserName?: () => string
  getDescription?: () => string
  getDuration?: () => number
  isSkippable?: () => boolean
  getContentType?: () => string
}

function describeAd(event: ImaEvent): string {
  try {
    const ad = (event as unknown as { getAd?: () => AdInfo }).getAd?.()
    if (!ad) return 'no ad information'
    const parts: string[] = []
    const title = ad.getTitle?.()
    const advertiser = ad.getAdvertiserName?.()
    const description = ad.getDescription?.()
    const duration = ad.getDuration?.()
    if (title) parts.push(`title: ${title}`)
    if (advertiser) parts.push(`advertiser: ${advertiser}`)
    if (description) parts.push(`description: ${description}`)
    if (typeof duration === 'number' && duration > 0) parts.push(`duration: ${Math.round(duration)}s`)
    if (ad.isSkippable) parts.push(ad.isSkippable() ? 'skippable' : 'not skippable')
    const type = ad.getContentType?.()
    if (type) parts.push(`type: ${type}`)
    return parts.length ? parts.join(' | ') : 'no ad information'
  } catch {
    return 'no ad information'
  }
}

function describeError(event: ImaEvent): string {
  const error = event.getError?.()
  if (!error) return 'unknown error'
  const vast = error.getVastErrorCode?.()
  return `IMA ${error.getErrorCode()}${vast ? ` / VAST ${vast}` : ''}: ${error.getMessage()}`
}

function AdTestPage() {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [log, setLog] = useState<string[]>([])
  const layerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    document.title = 'Top Ten — Ad test'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    // Load Google's player script early so the tap that starts an ad is not spent waiting for it.
    loadImaSdk().catch(() => { /* reported when an ad is requested */ })
    return () => { meta.remove() }
  }, [])

  useEffect(() => {
    if (round === 0) return
    const container = layerRef.current
    const video = videoRef.current
    if (!container || !video) return

    let active = true
    let adsManager: ImaAdsManager | null = null
    let adsLoader: ImaAdsLoader | null = null
    let displayContainer: ImaAdDisplayContainer | null = null
    let startTimer = 0
    let started = false

    const note = (text: string) => {
      if (!active) return
      const time = new Date().toLocaleTimeString('en-GB')
      setLog((old) => [...old.slice(-59), `${time}  ${text}`])
    }
    const fail = (text: string) => {
      window.clearTimeout(startTimer)
      note(text)
      if (active) setPhase('failed')
    }

    setPhase('requesting')
    setLog([])
    note(`request #${round}`)

    loadImaSdk()
      .then((ima) => {
        if (!active) return
        displayContainer = new ima.AdDisplayContainer(container, video)
        displayContainer.initialize()
        adsLoader = new ima.AdsLoader(displayContainer)
        adsLoader.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (event) => fail(`loader error: ${describeError(event)}`))

        adsLoader.addEventListener(ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, (event) => {
          if (!active || !event.getAdsManager) return
          note('ad response received')
          adsManager = event.getAdsManager(video)
          const types = ima.AdEvent.Type
          adsManager.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (errorEvent) => fail(`ad error: ${describeError(errorEvent)}`))
          adsManager.addEventListener(types.LOADED, (loaded) => note(`loaded: ${describeAd(loaded)}`))
          adsManager.addEventListener(types.STARTED, () => {
            started = true
            window.clearTimeout(startTimer)
            note('started')
            if (active) setPhase('playing')
          })
          adsManager.addEventListener(types.SKIPPABLE_STATE_CHANGED, () => note('skip button state changed'))
          adsManager.addEventListener(types.CLICK, () => note('clicked'))
          adsManager.addEventListener(types.LOG, (logEvent) => {
            const data = logEvent.getAdData?.()
            note(`log: ${data ? JSON.stringify(data) : ''}`)
          })
          adsManager.addEventListener(types.SKIPPED, () => { note('skipped'); if (active) setPhase('skipped') })
          adsManager.addEventListener(types.COMPLETE, () => { note('completed'); if (active) setPhase('completed') })
          adsManager.addEventListener(types.ALL_ADS_COMPLETED, () => {
            if (!started) fail('no playable ad (no fill or an empty response)')
          })
          try {
            adsManager.init(container.clientWidth, container.clientHeight, ima.ViewMode.NORMAL)
            adsManager.start()
          } catch (error) {
            fail(`start failed: ${error instanceof Error ? error.message : String(error)}`)
          }
        })

        const request = new ima.AdsRequest()
        request.adTagUrl = TEST_VAST_TAG
        request.linearAdSlotWidth = container.clientWidth
        request.linearAdSlotHeight = container.clientHeight
        adsLoader.requestAds(request)
        startTimer = window.setTimeout(() => fail(`timeout: no ad started after ${AD_START_TIMEOUT_MS / 1000}s`), AD_START_TIMEOUT_MS)
      })
      .catch((error: unknown) => {
        fail(`player script blocked or failed: ${error instanceof Error ? error.message : String(error)}`)
      })

    return () => {
      active = false
      window.clearTimeout(startTimer)
      adsManager?.destroy()
      adsLoader?.destroy()
      displayContainer?.destroy()
    }
  }, [round])

  return (
    <main className="adtest" dir="rtl" lang="ar">
      <h1>تجربة الإعلان</h1>
      <p className="adtest__note">صفحة تجريبية خاصة، غير مرتبطة بالموقع، ولا تعطي أي مكافأة. كل ضغطة تطلب إعلاناً جديداً.</p>

      <div className="adtest__stage">
        <video className="adtest__video" playsInline ref={videoRef} />
        {/* Google draws the ad controls (skip, learn more) inside this layer, so it sits above the video. */}
        <div className="adtest__layer" ref={layerRef} />
      </div>

      <p aria-live="polite" className={`adtest__status adtest__status--${phase}`}>{PHASE_TEXT[phase]}</p>
      <p className="adtest__count">عدد الطلبات: {round}</p>
      <button className="adtest__button" onClick={() => setRound((value) => value + 1)} type="button">إعلان جديد</button>

      <details className="adtest__log" open>
        <summary>السجل</summary>
        <pre dir="ltr">{log.length ? log.join('\n') : 'no events yet'}</pre>
        <p dir="ltr" className="adtest__tag">{TEST_VAST_TAG}</p>
      </details>
    </main>
  )
}

export default AdTestPage
