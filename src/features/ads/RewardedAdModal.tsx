import { useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS, VAST_TAG_URL } from './adConfig'
import { beginAdReward } from '../hearts/api'
import { loadImaSdk } from './loadImaSdk'
import './ads.css'

type AdStatus = 'loading' | 'playing' | 'completed' | 'skipped' | 'unavailable' | 'blocked'

const STATUS_TEXT: Record<AdStatus, string> = {
  loading: 'جارٍ تحميل الإعلان…',
  playing: 'شاهد الإعلان حتى يظهر زر التخطي واضغطه، أو أكمل الإعلان',
  completed: 'اكتمل الإعلان ✔',
  skipped: 'تم تخطي الإعلان',
  unavailable: 'ما في إعلان متاح هلق، جرّب بعد شوي.',
  blocked: 'تعذّر تحميل الإعلان. يمكن عندك مانع إعلانات.',
}

type RewardedAdModalProps = {
  onClose: () => void
  onReward?: (sessionId: string) => Promise<void>
}

function RewardedAdModal({ onClose, onReward }: RewardedAdModalProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<AdStatus>('loading')
  const [detail, setDetail] = useState('')
  const [rewardError, setRewardError] = useState('')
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
    let rewardClaimed = false
    let adStartedAt = 0
    let rewardSessionId: string | null = null

    function fail(source: string, event?: ImaEvent) {
      const error = event?.getError?.()
      const text = error ? `${source}: ${error.getErrorCode()} ${error.getMessage()}` : source
      console.error('Ad error:', text)
      if (active) setDetail(text)
      finish('unavailable')
    }

    function finish(next: AdStatus) {
      if (!active) return
      window.clearTimeout(startTimer)
      setStatus(next)
    }

    const prepareAd = onReward
      ? beginAdReward().then((sessionId) => { rewardSessionId = sessionId })
      : Promise.resolve()

    prepareAd.then(() => loadImaSdk())
      .then((ima) => {
        if (!active || !container || !video) return
        if (!VAST_TAG_URL) throw new Error('VITE_REWARDED_AD_TAG_URL is not configured.')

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
            adStartedAt = Date.now()
            if (active) setStatus('playing')
          })
          async function qualifyAd(outcome: 'completed' | 'skipped') {
            if (!active || rewardClaimed || !adStartedAt) return
            if (outcome === 'skipped' && Date.now() - adStartedAt < 5_000) {
              setRewardError('يجب مشاهدة الإعلان حتى يظهر زر التخطي ثم الضغط عليه.')
              finish('unavailable')
              return
            }
            rewardClaimed = true
            try {
              if (onReward) {
                if (!rewardSessionId) throw new Error('تعذّر بدء جلسة الإعلان.')
                await onReward(rewardSessionId)
              }
              finish(outcome)
            } catch (error) {
              rewardClaimed = false
              setRewardError(error instanceof Error ? error.message : 'تعذّر إضافة القلب.')
              finish('unavailable')
            }
          }
          adsManager.addEventListener(ima.AdEvent.Type.COMPLETE, () => { void qualifyAd('completed') })
          adsManager.addEventListener(ima.AdEvent.Type.SKIPPED, () => { void qualifyAd('skipped') })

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
      {rewardError && <p className="ad-modal__detail" role="alert">{rewardError}</p>}
      <div className="ad-modal__stage">
        <video className="ad-modal__video" playsInline ref={videoRef} />
        {/* Google draws the ad controls (skip, learn more) inside this layer, so it must sit above the video. */}
        <div className="ad-modal__layer" ref={containerRef} />
      </div>
    </div>
  )
}

export default RewardedAdModal
