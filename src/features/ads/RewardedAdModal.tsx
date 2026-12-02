import { useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS, VAST_TAG_URL } from './adConfig'
import { loadImaSdk } from './loadImaSdk'
import './ads.css'

type AdStatus = 'loading' | 'playing' | 'completed' | 'skipped' | 'unavailable' | 'blocked'

const STATUS_TEXT: Record<AdStatus, string> = {
  loading: 'جارٍ تحميل الإعلان…',
  playing: 'شاهد الإعلان للنهاية',
  completed: 'اكتمل الإعلان ✔',
  skipped: 'تم تخطي الإعلان',
  unavailable: 'ما في إعلان متاح هلق، جرّب بعد شوي.',
  blocked: 'تعذّر تحميل الإعلان. يمكن عندك مانع إعلانات.',
}

type RewardedAdModalProps = {
  onClose: () => void
}

function RewardedAdModal({ onClose }: RewardedAdModalProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<AdStatus>('loading')
  // TEST ONLY: shows the technical reason on screen so it can be read on a phone.
  const [detail, setDetail] = useState('')
  const [rawReply, setRawReply] = useState('')
  const [eventLog, setEventLog] = useState<string[]>([])
  const finished = status === 'completed' || status === 'skipped' || status === 'unavailable' || status === 'blocked'

  useEffect(() => {
    const container = containerRef.current
    const video = videoRef.current
    if (!container || !video) return

    let active = true
    let adsManager: ImaAdsManager | null = null
    let adsLoader: ImaAdsLoader | null = null
    let displayContainer: ImaAdDisplayContainer | null = null
    let startTimer: number | undefined

    const startedAt = Date.now()
    function note(text: string) {
      if (!active) return
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
      setEventLog((previous) => [...previous.slice(-12), `${seconds}s ${text}`])
    }

    // TEST ONLY: read the ad reply once to show where a click on the ad is supposed to lead.
    fetch(VAST_TAG_URL)
      .then((response) => response.text())
      .then((body) => {
        const doc = new DOMParser().parseFromString(body, 'text/xml')
        const click = doc.getElementsByTagName('ClickThrough')[0]?.textContent?.trim()
        const wrapper = doc.getElementsByTagName('VASTAdTagURI')[0]?.textContent?.trim()
        note(click ? `ClickThrough: ${click.slice(0, 120)}` : wrapper ? 'wrapper tag (no ClickThrough here)' : 'NO ClickThrough in the reply')
      })
      .catch(() => note('could not read the reply for ClickThrough'))

    function fail(source: string, event?: ImaEvent) {
      const error = event?.getError?.()
      const text = error ? `${source}: ${error.getErrorCode()} ${error.getMessage()}` : source
      console.error('Ad error:', text)
      if (active) setDetail(text)
      finish('unavailable')
      // TEST ONLY: ask the ad server again, without playing anything, to show exactly what it replies.
      fetch(VAST_TAG_URL)
        .then(async (response) => {
          const body = await response.text()
          if (active) setRawReply(`HTTP ${response.status} ${response.headers.get('content-type') ?? ''}\n\n${body.slice(0, 4000) || '(empty body)'}`)
        })
        .catch((fetchError: unknown) => {
          if (active) setRawReply(`Could not read the reply (the browser may block it): ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`)
        })
    }

    function finish(next: AdStatus) {
      if (!active) return
      window.clearTimeout(startTimer)
      setStatus(next)
    }

    loadImaSdk()
      .then((ima) => {
        if (!active || !container || !video) return

        // Must run inside a user gesture on iOS; the modal opens from a tap, so this is fine.
        displayContainer = new ima.AdDisplayContainer(container, video)
        displayContainer.initialize()
        adsLoader = new ima.AdsLoader(displayContainer)

        adsLoader.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (event) => fail('loader', event))

        adsLoader.addEventListener(ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, (event) => {
          if (!active || !event.getAdsManager) return
          adsManager = event.getAdsManager(video)

          adsManager.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (errorEvent) => fail('manager', errorEvent))
          adsManager.addEventListener(ima.AdEvent.Type.STARTED, () => {
            window.clearTimeout(startTimer)
            if (active) setStatus('playing')
          })
          const types = ima.AdEvent.Type
          const logged: Array<[string | undefined, string]> = [
            [types.LOADED, 'loaded'],
            [types.CLICK, 'CLICK event from the ad'],
            [types.PAUSED ?? types.AD_PAUSED, 'paused'],
            [types.RESUMED, 'resumed'],
            [types.SKIPPABLE_STATE_CHANGED, 'skip button state changed'],
          ]
          for (const [type, label] of logged) {
            if (type) adsManager.addEventListener(type, () => note(label))
          }
          adsManager.addEventListener(ima.AdEvent.Type.COMPLETE, () => finish('completed'))
          adsManager.addEventListener(ima.AdEvent.Type.SKIPPED, () => finish('skipped'))

          try {
            adsManager.init(container.clientWidth, container.clientHeight, ima.ViewMode.NORMAL)
            adsManager.start()
          } catch (error) {
            fail(`start: ${error instanceof Error ? error.message : String(error)}`)
          }
        })

        const request = new ima.AdsRequest()
        request.adTagUrl = VAST_TAG_URL
        request.linearAdSlotWidth = container.clientWidth
        request.linearAdSlotHeight = container.clientHeight
        adsLoader.requestAds(request)

        startTimer = window.setTimeout(() => fail('timeout: no ad started'), AD_START_TIMEOUT_MS)
      })
      .catch((error: unknown) => {
        setDetail(`sdk: ${error instanceof Error ? error.message : String(error)}`)
        finish('blocked')
      })

    return () => {
      active = false
      window.clearTimeout(startTimer)
      adsManager?.destroy()
      adsLoader?.destroy()
      displayContainer?.destroy()
    }
  }, [])

  return (
    <div className="ad-modal" role="dialog" aria-modal="true" aria-label="إعلان" dir="rtl" lang="ar">
      <div className="ad-modal__bar">
        <span className="ad-modal__status" role="status">{STATUS_TEXT[status]}</span>
        <button className="ad-modal__close" onClick={onClose} type="button">
          {finished ? 'إغلاق' : 'إلغاء'}
        </button>
      </div>
      {detail && <p className="ad-modal__detail" dir="ltr">{detail}</p>}
      {eventLog.length > 0 && <pre className="ad-modal__log" dir="ltr">{eventLog.join('\n')}</pre>}
      {rawReply && <pre className="ad-modal__raw" dir="ltr">{rawReply}</pre>}
      <div className="ad-modal__stage">
        <video className="ad-modal__video" playsInline ref={videoRef} />
        {/* Google draws the ad controls (skip, learn more) inside this layer, so it must sit above the video. */}
        <div className="ad-modal__layer" ref={containerRef} />
      </div>
    </div>
  )
}

export default RewardedAdModal
