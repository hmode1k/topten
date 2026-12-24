import { useEffect, useRef, useState } from 'react'
import { AD_MAX_ATTEMPTS, AD_RETRY_DELAY_MS, AD_START_TIMEOUT_MS } from './adConfig'
import { beginAdReward } from '../hearts/api'
import { isProgrammaticPop, markProgrammaticBack, registerModalGuard } from '../../lib/navigationGuard'
import { friendlyError } from '../../lib/errors'
import { loadPlaygama } from './playgama'
import './ads.css'

type AdStatus =
  | 'loading'        // asking for an ad (this includes the quiet retries)
  | 'playing'        // Playgama is showing the ad
  | 'completed'      // watched and rewarded
  | 'closed'         // the ad was closed before the reward was earned
  | 'unavailable'    // no ad after all the tries
  | 'timedOut'       // the ads took too long to start on every try
  | 'adError'        // the ad network reported a problem on every try
  | 'blocked'        // the ad script could not load (often an ad blocker)
  | 'startFailed'    // the server would not start a reward session (offline, signed out...)
  | 'rewardFailed'   // the ad was watched but adding the reward failed

const STATUS_TEXT: Record<AdStatus, string> = {
  loading: 'جارٍ تحميل الإعلان…',
  playing: 'شاهد الإعلان حتى النهاية لتحصل على المكافأة',
  completed: 'اكتمل الإعلان ✔',
  closed: 'أُغلق الإعلان قبل أن يكتمل، لذا لا مكافأة.',
  unavailable: 'لا يوجد إعلان متاح الآن، جرّب بعد قليل.',
  timedOut: 'تأخّر تحميل الإعلان. تأكد من اتصالك بالإنترنت ثم جرّب مرة أخرى.',
  adError: 'تعذّر تشغيل الإعلان الآن. جرّب مرة أخرى بعد قليل.',
  blocked: 'تعذّر تحميل الإعلان. تأكد من اتصالك بالإنترنت، وإذا كان لديك مانع إعلانات فأوقفه ثم أعد المحاولة.',
  startFailed: 'تعذّر بدء الإعلان.',
  rewardFailed: 'شاهدت الإعلان لكن تعذّرت إضافة المكافأة.',
}

// What one request for an ad ended with.
type Outcome =
  | { kind: 'rewarded' }
  | { kind: 'closed' }
  // No ad this time, worth trying again. `reason` is technical text for the console only; `cause` decides the message.
  | { kind: 'noad'; cause: 'nofill' | 'timeout' | 'error'; reason: string }
  | { kind: 'blocked'; reason: string } // the script itself did not load

type RewardedAdModalProps = {
  onClose: () => void
  onReward?: (sessionId: string) => Promise<void>
}

function wait(ms: number) {
  return new Promise<void>((resolve) => { window.setTimeout(resolve, ms) })
}

// The player never sees the ad network's own wording, only our messages. The wording goes to the console.
function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

function RewardedAdModal({ onClose, onReward }: RewardedAdModalProps) {
  const [status, setStatus] = useState<AdStatus>('loading')
  const [rewardError, setRewardError] = useState('')
  const [claiming, setClaiming] = useState(false)
  const [earned, setEarned] = useState(false)
  const [runId, setRunId] = useState(0)
  const onCloseRef = useRef(onClose)
  const onRewardRef = useRef(onReward)
  // Kept between tries: the same reward session is used for every attempt, and once the ad was watched the reward
  // is claimed again (not the ad shown again) if the first claim failed.
  const sessionIdRef = useRef<string | null>(null)
  // The request for that session, kept so that running the effect twice (React StrictMode in development) or
  // retrying does not open a second session while the first is still being created.
  const sessionRequestRef = useRef<Promise<string> | null>(null)
  const earnedRef = useRef(false)
  // True from the moment the ad was finished until the reward is added: the back button must not close the
  // screen then, or the reward would be added on the server while this screen is gone.
  const claimingRef = useRef(false)
  const finished = status !== 'loading' && status !== 'playing'
  const canRetry = status === 'unavailable' || status === 'timedOut' || status === 'adError' || status === 'blocked'
    || status === 'closed' || status === 'startFailed' || status === 'rewardFailed'

  useEffect(() => {
    onCloseRef.current = onClose
    onRewardRef.current = onReward
  }, [onClose, onReward])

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
      if (claimingRef.current) {
        // Stay on this screen: put the history step back and wait for the reward to be added.
        window.history.pushState({ adGuard: true }, '')
        return
      }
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

    function show(next: AdStatus) {
      if (active) setStatus(next)
    }

    // Asks Playgama for one rewarded ad and says how it ended.
    function requestOnce(): Promise<Outcome> {
      return new Promise<Outcome>((resolve) => {
        let settled = false
        let startTimer = 0
        const done = (outcome: Outcome) => {
          if (settled) return
          settled = true
          window.clearTimeout(startTimer)
          resolve(outcome)
        }
        startTimer = window.setTimeout(() => done({ kind: 'noad', cause: 'timeout', reason: 'timeout: no ad started' }), AD_START_TIMEOUT_MS)

        loadPlaygama().then(
          (sdk) => {
            if (!active) { done({ kind: 'noad', cause: 'error', reason: 'cancelled' }); return }
            sdk.requestOutOfPageAd('rewarded').then(
              (banner) => {
                banner.addEventListener('ready', () => {
                  window.clearTimeout(startTimer)
                  if (!active) return
                  show('playing')
                  Promise.resolve(banner.show()).catch((error: unknown) => {
                    done({ kind: 'noad', cause: 'error', reason: `show: ${errorText(error)}` })
                  })
                })
                banner.addEventListener('rewarded', () => done({ kind: 'rewarded' }))
                // A moment's grace: if the SDK reports the close just before the reward, the reward still counts.
                banner.addEventListener('closed', () => { window.setTimeout(() => done({ kind: 'closed' }), 1_500) })
                banner.addEventListener('empty', () => done({ kind: 'noad', cause: 'nofill', reason: 'no ad available (no fill)' }))
              },
              (error: unknown) => done({ kind: 'noad', cause: 'error', reason: `request: ${errorText(error)}` }),
            )
          },
          (error: unknown) => done({ kind: 'blocked', reason: `sdk: ${errorText(error)}` }),
        )
      })
    }

    // The video was watched to the end: only now is the server asked for the reward.
    async function claim() {
      claimingRef.current = true
      setClaiming(true)
      try {
        const reward = onRewardRef.current
        if (reward) {
          if (!sessionIdRef.current) throw new Error('تعذّر بدء جلسة الإعلان.')
          await reward(sessionIdRef.current)
        }
        claimingRef.current = false
        if (active) { setClaiming(false); show('completed') }
      } catch (error) {
        console.error('Ad reward failed:', error)
        claimingRef.current = false
        if (active) {
          setClaiming(false)
          setRewardError(friendlyError(error, 'تعذّر احتساب المكافأة.'))
          show('rewardFailed')
        }
      }
    }

    async function run() {
      // The ad was already watched on an earlier try and only the reward call failed: do not show another ad.
      if (earnedRef.current) {
        await claim()
        return
      }

      if (onRewardRef.current && !sessionIdRef.current) {
        try {
          sessionRequestRef.current ??= beginAdReward()
          sessionIdRef.current = await sessionRequestRef.current
        } catch (error) {
          sessionRequestRef.current = null
          if (!active) return
          setRewardError(friendlyError(error, 'تعذّر بدء الإعلان.'))
          show('startFailed')
          return
        }
      }

      let lastReason = ''
      let lastCause: 'nofill' | 'timeout' | 'error' = 'nofill'
      for (let attempt = 1; attempt <= AD_MAX_ATTEMPTS && active; attempt += 1) {
        const outcome = await requestOnce()
        if (!active) return
        if (outcome.kind === 'rewarded') {
          earnedRef.current = true
          setEarned(true)
          await claim()
          return
        }
        if (outcome.kind === 'closed') {
          show('closed')
          return
        }
        if (outcome.kind === 'blocked') {
          console.error('Ad error:', outcome.reason)
          show('blocked')
          return
        }
        // No ad this time: stay on "loading" and quietly try again.
        lastReason = outcome.reason
        lastCause = outcome.cause
        console.warn(`Ad attempt ${attempt}/${AD_MAX_ATTEMPTS}:`, lastReason)
        if (attempt < AD_MAX_ATTEMPTS) {
          show('loading')
          await wait(AD_RETRY_DELAY_MS)
        }
      }
      if (!active) return
      console.warn('No ad after all tries:', lastReason)
      show(lastCause === 'timeout' ? 'timedOut' : lastCause === 'error' ? 'adError' : 'unavailable')
    }

    void run()

    return () => { active = false }
  }, [runId])

  function retry() {
    setRewardError('')
    setStatus('loading')
    setRunId((id) => id + 1)
  }

  return (
    <div className="ad-modal" role="dialog" aria-modal="true" aria-label="إعلان" dir="rtl" lang="ar">
      <div className="ad-modal__bar">
        <span className="ad-modal__status" role="status">{STATUS_TEXT[status]}</span>
        <button className="ad-modal__close" disabled={claiming} onClick={onClose} type="button">
          {finished ? 'إغلاق' : 'إلغاء'}
        </button>
      </div>
      {rewardError && <p className="ad-modal__detail" role="alert">{rewardError}</p>}
      {/* The ad itself is drawn over the page by Playgama; this screen is only the background and the status. */}
      <div className="ad-modal__stage">
        {status === 'completed' && <p className="ad-modal__message">تمت إضافة المكافأة ✔</p>}
        {(status === 'loading' || status === 'playing') && (
          <p className="ad-modal__message" role="status">
            لحظة من فضلك
            {/* The same moving dots as the loading screen (styles in App.css). */}
            <span aria-hidden="true" className="auth-loading__dots"><span>.</span><span>.</span><span>.</span></span>
          </p>
        )}
        {canRetry && (
          <button className="ad-modal__retry" disabled={claiming} onClick={retry} type="button">
            {earned ? 'أعد محاولة إضافة المكافأة' : status === 'closed' ? 'شاهد إعلانًا' : 'حاول مرة أخرى'}
          </button>
        )}
      </div>
    </div>
  )
}

export default RewardedAdModal
