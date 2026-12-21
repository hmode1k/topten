import { useEffect, useRef, useState } from 'react'
import { AD_START_TIMEOUT_MS } from './adConfig'
import { beginAdReward } from '../hearts/api'
import { isProgrammaticPop, markProgrammaticBack, registerModalGuard } from '../../lib/navigationGuard'
import { friendlyError } from '../../lib/errors'
import { loadPlaygama } from './playgama'
import './ads.css'

type AdStatus = 'loading' | 'playing' | 'completed' | 'closed' | 'unavailable' | 'blocked'

const STATUS_TEXT: Record<AdStatus, string> = {
  loading: 'جارٍ تحميل الإعلان…',
  playing: 'شاهد الإعلان حتى النهاية لتحصل على المكافأة',
  completed: 'اكتمل الإعلان ✔',
  closed: 'أُغلق الإعلان قبل أن يكتمل، لذا لا مكافأة.',
  unavailable: 'لا يوجد إعلان متاح الآن، جرّب بعد قليل.',
  blocked: 'تعذّر تحميل الإعلان. ربما لديك مانع إعلانات.',
}

type RewardedAdModalProps = {
  onClose: () => void
  onReward?: (sessionId: string) => Promise<void>
}

function RewardedAdModal({ onClose, onReward }: RewardedAdModalProps) {
  const [status, setStatus] = useState<AdStatus>('loading')
  const [detail, setDetail] = useState('')
  const [rewardError, setRewardError] = useState('')
  const [claiming, setClaiming] = useState(false)
  const finished = status === 'completed' || status === 'closed' || status === 'unavailable' || status === 'blocked'
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // The browser's back button closes the ad screen instead of leaving the game (one extra history step is pushed).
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
      onCloseRef.current()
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
  }, [])

  useEffect(() => {
    let active = true
    let startTimer: number | undefined
    let rewardClaimed = false
    let rewardSessionId: string | null = null

    function finish(next: AdStatus) {
      if (!active) return
      window.clearTimeout(startTimer)
      setStatus(next)
    }

    function fail(source: string) {
      console.error('Ad error:', source)
      if (active) setDetail(source)
      finish('unavailable')
    }

    // Playgama says the video was watched to the end: now (and only now) the server is asked for the reward.
    async function claim() {
      if (!active || rewardClaimed) return
      rewardClaimed = true
      setClaiming(true)
      try {
        if (onReward) {
          if (!rewardSessionId) throw new Error('تعذّر بدء جلسة الإعلان.')
          await onReward(rewardSessionId)
        }
        setClaiming(false)
        finish('completed')
      } catch (error) {
        rewardClaimed = false
        setClaiming(false)
        setRewardError(friendlyError(error, 'تعذّر احتساب المكافأة.'))
        finish('unavailable')
      }
    }

    async function run() {
      if (onReward) {
        try {
          rewardSessionId = await beginAdReward()
        } catch (error) {
          setRewardError(friendlyError(error, 'تعذّر بدء الإعلان.'))
          finish('unavailable')
          return
        }
      }
      if (!active) return
      startTimer = window.setTimeout(() => fail('timeout: no ad started'), AD_START_TIMEOUT_MS)
      try {
        const sdk = await loadPlaygama()
        const banner = await sdk.requestOutOfPageAd('rewarded')
        if (!active) return
        banner.addEventListener('ready', () => {
          window.clearTimeout(startTimer)
          if (!active) return
          setStatus('playing')
          Promise.resolve(banner.show()).catch((error: unknown) => {
            fail(`show: ${error instanceof Error ? error.message : String(error)}`)
          })
        })
        banner.addEventListener('rewarded', () => { void claim() })
        banner.addEventListener('closed', () => {
          // Closed before the reward was earned: nothing is given.
          if (active && !rewardClaimed) finish('closed')
        })
        banner.addEventListener('empty', () => fail('no ad available (no fill)'))
      } catch (error) {
        setDetail(`sdk: ${error instanceof Error ? error.message : String(error)}`)
        finish('blocked')
      }
    }

    void run()

    return () => {
      active = false
      window.clearTimeout(startTimer)
    }
  }, [])

  return (
    <div className="ad-modal" role="dialog" aria-modal="true" aria-label="إعلان" dir="rtl" lang="ar">
      <div className="ad-modal__bar">
        <span className="ad-modal__status" role="status">{STATUS_TEXT[status]}</span>
        <button className="ad-modal__close" disabled={claiming} onClick={onClose} type="button">
          {finished ? 'إغلاق' : 'إلغاء'}
        </button>
      </div>
      {detail && <p className="ad-modal__detail" dir="ltr">{detail}</p>}
      {rewardError && <p className="ad-modal__detail" role="alert">{rewardError}</p>}
      {/* The ad itself is drawn over the page by Playgama; this screen is only the background and the status. */}
      <div className="ad-modal__stage">
        <p className="ad-modal__message">
          {status === 'completed' ? 'تمت إضافة المكافأة ✔' : status === 'loading' || status === 'playing' ? 'لحظة من فضلك…' : ''}
        </p>
      </div>
    </div>
  )
}

export default RewardedAdModal
