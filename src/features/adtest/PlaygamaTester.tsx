import { useState } from 'react'
import { loadPlaygama, PLAYGAMA_SCRIPT } from '../ads/playgama'

// Test block for Playgama Ad (SDK v0.3, rewarded video). Playgama draws its own ad on top of the page, so there is no
// player here: only a button, a status line and a log. No reward is given.

const REQUEST_TIMEOUT_MS = 15_000

type Phase = 'idle' | 'requesting' | 'ready' | 'rewarded' | 'closed' | 'empty' | 'failed'

const PHASE_TEXT: Record<Phase, string> = {
  idle: 'اضغط «إعلان جديد» لطلب إعلان.',
  requesting: 'تم الطلب، بانتظار الإعلان…',
  ready: 'الإعلان جاهز ويُعرض.',
  rewarded: 'شاهد الإعلان كاملاً (كانت ستُعطى المكافأة).',
  closed: 'أُغلق الإعلان.',
  empty: 'لا يوجد إعلان متاح الآن (no fill).',
  failed: 'فشل الطلب (التفاصيل في السجل).',
}

function PlaygamaTester() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [count, setCount] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const request = async () => {
    if (busy) return
    const round = count + 1
    setCount(round)
    setBusy(true)
    setPhase('requesting')
    setLog([])
    let finished = false
    let timer = 0
    const note = (text: string) => {
      const time = new Date().toLocaleTimeString('en-GB')
      setLog((old) => [...old.slice(-59), `${time}  ${text}`])
    }
    const done = (next: Phase) => {
      finished = true
      window.clearTimeout(timer)
      setPhase(next)
      setBusy(false)
    }
    note(`request #${round}`)
    timer = window.setTimeout(() => {
      if (!finished) { note(`timeout: no ad after ${REQUEST_TIMEOUT_MS / 1000}s`); done('failed') }
    }, REQUEST_TIMEOUT_MS)

    try {
      const sdk = await loadPlaygama()
      note('SDK ready, requesting rewarded ad')
      const banner = await sdk.requestOutOfPageAd('rewarded')
      banner.addEventListener('ready', () => {
        note('ready, showing')
        window.clearTimeout(timer)
        setPhase('ready')
        Promise.resolve(banner.show()).catch((error: unknown) => {
          note(`show failed: ${error instanceof Error ? error.message : String(error)}`)
          done('failed')
        })
      })
      banner.addEventListener('rewarded', () => { note('rewarded (video finished)'); setPhase('rewarded') })
      banner.addEventListener('closed', () => { note('closed'); setBusy(false); setPhase((old) => (old === 'rewarded' ? old : 'closed')) })
      banner.addEventListener('empty', () => { note('empty: no fill'); done('empty') })
    } catch (error) {
      note(`error: ${error instanceof Error ? error.message : String(error)}`)
      done('failed')
    }
  }

  return (
    <section className="adtest__block" aria-label="Playgama">
      <h2>Playgama (إعلان بمكافأة، SDK)</h2>
      <p className="adtest__note">هنا لا يوجد مشغّل داخل الصفحة: بلاي جاما يعرض الإعلان فوق الصفحة بنفسه.</p>
      <p aria-live="polite" className={`adtest__status adtest__status--${phase === 'rewarded' ? 'completed' : phase === 'failed' || phase === 'empty' ? 'failed' : phase}`}>{PHASE_TEXT[phase]}</p>
      <p className="adtest__count">عدد الطلبات: {count}</p>
      <button className="adtest__button" disabled={busy} onClick={request} type="button">إعلان جديد</button>

      <details className="adtest__log" open>
        <summary>السجل</summary>
        <pre dir="ltr">{log.length ? log.join('\n') : 'no events yet'}</pre>
        <p dir="ltr" className="adtest__tag">{PLAYGAMA_SCRIPT}</p>
      </details>
    </section>
  )
}

export default PlaygamaTester
