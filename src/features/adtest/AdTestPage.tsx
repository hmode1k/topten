import { useEffect } from 'react'
import { VAST_TAG_URL } from '../ads/adConfig'
import { loadImaSdk } from '../ads/loadImaSdk'
import AdTester from './AdTester'
import PlaygamaTester from './PlaygamaTester'
import './adtest.css'

// A private test page for VAST video ad tags. Each block uses the same Google IMA player as the game's ad window,
// but the page is not linked anywhere, is hidden from search engines, and gives no reward. Delete it when the ad
// testing is over.
const EXOCLICK_VAST_TAG = 'https://s.magsrv.com/v1/vast.php?idz=6142432'

function AdTestPage() {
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

  return (
    <main className="adtest" dir="rtl" lang="ar">
      <h1>تجربة الإعلان</h1>
      <p className="adtest__note">صفحة تجريبية خاصة، غير مرتبطة بالموقع، ولا تعطي أي مكافأة. كل ضغطة تطلب إعلاناً جديداً. جرّب كل شبكة على حدة.</p>

      <PlaygamaTester />
      <AdTester title="ExoClick" vastTag={EXOCLICK_VAST_TAG} />
      <AdTester title="HilltopAds (الإعلان الحالي في اللعبة)" vastTag={VAST_TAG_URL} />
    </main>
  )
}

export default AdTestPage
