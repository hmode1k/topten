import { useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS } from '../ads/adConfig'
import { loadImaSdk } from '../ads/loadImaSdk'

// One test player for one VAST tag, using the same Google IMA player as the game's ad window. No reward is given.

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

type AdTesterProps = {
  /** Name shown above the player, for example the network. */
  title: string
  vastTag: string
}

function AdTester({ title, vastTag }: AdTesterProps) {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [log, setLog] = useState<string[]>([])
  const layerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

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
        request.adTagUrl = vastTag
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
  }, [round, vastTag])

  return (
    <section className="adtest__block" aria-label={title}>
      <h2>{title}</h2>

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
        <p dir="ltr" className="adtest__tag">{vastTag}</p>
      </details>
    </section>
  )
}

export default AdTester
