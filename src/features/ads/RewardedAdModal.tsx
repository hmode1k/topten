import { useCallback, useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS, VAST_TAG_URL } from './adConfig'
import { beginAdReward } from '../hearts/api'
import { isProgrammaticPop, markProgrammaticBack, registerModalGuard } from '../../lib/navigationGuard'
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
  const [diagnosticLines, setDiagnosticLines] = useState<string[]>([])
  const [claiming, setClaiming] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const adsManagerRef = useRef<ImaAdsManager | null>(null)
  const finished = status === 'completed' || status === 'skipped' || status === 'unavailable' || status === 'blocked'
  // Leaving while the ad is still running means the reward is lost, so the player is asked first.
  const guarded = !finished && !claiming
  const guardedRef = useRef(guarded)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    guardedRef.current = guarded
    onCloseRef.current = onClose
  }, [guarded, onClose])

  const askToLeave = useCallback(() => {
    setConfirmLeave(true)
    try { adsManagerRef.current?.pause() } catch { /* the ad may not be pausable yet */ }
  }, [])

  function keepWatching() {
    setConfirmLeave(false)
    try { adsManagerRef.current?.resume() } catch { /* nothing to resume */ }
  }

  function requestClose() {
    if (guarded) askToLeave()
    else onClose()
  }

  // The browser asks before the tab is closed or reloaded while the ad is running.
  useEffect(() => {
    if (!guarded) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [guarded])

  // The browser's back button: stand on one extra history step; going back asks first (or closes the ad if it is over).
  useEffect(() => {
    const releaseGuard = registerModalGuard()
    let pushed = false
    // Pushed on a timer so React StrictMode's quick mount/unmount in development only pushes once.
    const timer = window.setTimeout(() => {
      window.history.pushState({ adGuard: true }, '')
      pushed = true
    }, 0)

    function handlePopState(event: PopStateEvent) {
      if (isProgrammaticPop(event)) return
      if (!pushed) return
      pushed = false
      if (guardedRef.current) {
        window.history.pushState({ adGuard: true }, '')
        pushed = true
        askToLeave()
      } else {
        onCloseRef.current()
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => {
      releaseGuard()
      window.clearTimeout(timer)
      window.removeEventListener('popstate', handlePopState)
      if (pushed && (window.history.state as { adGuard?: boolean } | null)?.adGuard) {
        markProgrammaticBack()
        window.history.back()
      }
    }
  }, [askToLeave])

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

    function addDiagnostic(message: string) {
      const line = `${new Date().toLocaleTimeString()} ${message}`
      console.info('[IMA]', line)
      if (active) setDiagnosticLines((current) => [...current, line].slice(-30))
    }

    function fail(source: string, event?: ImaEvent) {
      const error = event?.getError?.()
      const vastCode = error?.getVastErrorCode?.()
      const text = error
        ? `${source}: IMA ${error.getErrorCode()}${vastCode ? ` / VAST ${vastCode}` : ''} ${error.getMessage()}`
        : source
      addDiagnostic(`ERROR ${text}`)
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

    addDiagnostic('Ad modal opened.')
    prepareAd.then(() => loadImaSdk())
      .then((ima) => {
        if (!active || !container || !video) return
        if (!VAST_TAG_URL) throw new Error('VAST ad tag is not configured.')
        addDiagnostic('IMA SDK ready; requesting VAST tag.')

        // Must run inside a user gesture on iOS; the modal opens from a tap, so this is fine.
        displayContainer = new ima.AdDisplayContainer(container, video)
        displayContainer.initialize()
        adsLoader = new ima.AdsLoader(displayContainer)

        adsLoader.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (event) => fail('loader', event))

        adsLoader.addEventListener(ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, (event) => {
          if (!active || !event.getAdsManager) return
          addDiagnostic('Ads manager loaded.')
          adsManager = event.getAdsManager(video)
          adsManagerRef.current = adsManager

          adsManager.addEventListener(ima.AdErrorEvent.Type.AD_ERROR, (errorEvent) => fail('manager', errorEvent))
          adsManager.addEventListener(ima.AdEvent.Type.LOADED, () => addDiagnostic('Ad creative loaded.'))
          adsManager.addEventListener(ima.AdEvent.Type.LOG, (event) => {
            const adError = event.getAdData?.()?.adError
            if (adError && typeof adError === 'object') {
              const imaError = adError as ImaAdError
              const code = typeof imaError.getErrorCode === 'function' ? imaError.getErrorCode() : 'unknown'
              const vastCode = typeof imaError.getVastErrorCode === 'function' ? imaError.getVastErrorCode() : undefined
              const message = typeof imaError.getMessage === 'function' ? imaError.getMessage() : 'No message provided.'
              addDiagnostic(`Non-fatal IMA error ${code}${vastCode ? ` / VAST ${vastCode}` : ''}: ${message}`)
            } else {
              const data = event.getAdData?.()
              const keys = data ? Object.keys(data).join(', ') : 'no extra details'
              addDiagnostic(`IMA LOG event: ${keys}`)
            }
          })
          adsManager.addEventListener(ima.AdEvent.Type.STARTED, () => {
            window.clearTimeout(startTimer)
            adStartedAt = Date.now()
            addDiagnostic('Ad playback started.')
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
            setClaiming(true)
            try {
              if (onReward) {
                if (!rewardSessionId) throw new Error('تعذّر بدء جلسة الإعلان.')
                await onReward(rewardSessionId)
              }
              finish(outcome)
            } catch (error) {
              rewardClaimed = false
              setClaiming(false)
              setRewardError(error instanceof Error ? error.message : 'تعذّر إضافة القلب.')
              finish('unavailable')
            }
          }
          adsManager.addEventListener(ima.AdEvent.Type.COMPLETE, () => { void qualifyAd('completed') })
          adsManager.addEventListener(ima.AdEvent.Type.SKIPPED, () => { void qualifyAd('skipped') })
          adsManager.addEventListener(ima.AdEvent.Type.ALL_ADS_COMPLETED, () => {
            addDiagnostic('All ads completed (or the response contained no playable ad).')
            if (!adStartedAt) {
              setDetail('IMA returned no playable ad. Check the diagnostics below for no-fill or response errors.')
              finish('unavailable')
            }
          })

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
        addDiagnostic(`VAST request sent to ${new URL(VAST_TAG_URL).host}.`)
        adsLoader.requestAds(request)

        startTimer = window.setTimeout(() => fail('timeout: no ad started'), AD_START_TIMEOUT_MS)
      })
      .catch((error: unknown) => {
        const message = `sdk: ${error instanceof Error ? error.message : String(error)}`
        addDiagnostic(`ERROR ${message}`)
        setDetail(message)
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
        <button className="ad-modal__close" onClick={requestClose} type="button">
          {finished ? 'إغلاق' : 'إلغاء'}
        </button>
      </div>
      {detail && <p className="ad-modal__detail" dir="ltr">{detail}</p>}
      {rewardError && <p className="ad-modal__detail" role="alert">{rewardError}</p>}
      <details className="ad-modal__diagnostics" open={status === 'unavailable' || status === 'blocked'}>
        <summary>تشخيص الإعلان</summary>
        <pre>{diagnosticLines.join('\n') || 'بانتظار أحداث الإعلان…'}</pre>
      </details>
      <div className="ad-modal__stage">
        <video className="ad-modal__video" playsInline ref={videoRef} />
        {/* Google draws the ad controls (skip, learn more) inside this layer, so it must sit above the video. */}
        <div className="ad-modal__layer" ref={containerRef} />
      </div>
      {confirmLeave && guarded && (
        <div
          className="leave-confirm leave-confirm--above-ad"
          onKeyDown={(event) => { if (event.key === 'Escape') keepWatching() }}
          role="presentation"
        >
          <section
            aria-describedby="ad-leave-body"
            aria-labelledby="ad-leave-title"
            aria-modal="true"
            className="leave-confirm__card"
            role="dialog"
          >
            <h2 id="ad-leave-title">بدك تطلع؟</h2>
            <p id="ad-leave-body">إذا طلعت هلق من الإعلان رح تخسر القلب.</p>
            <button
              autoFocus
              className="pixel-button pixel-button--play leave-confirm__button"
              onClick={keepWatching}
              type="button"
            >
              كمّل الإعلان
            </button>
            <button
              className="pixel-button leave-confirm__button leave-confirm__button--leave"
              onClick={onClose}
              type="button"
            >
              اطلع بدون قلب
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default RewardedAdModal
