import { useEffect, useRef, useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import CategoryFilterDialog from '../suggestions/CategoryFilterDialog'
import CategorySelector from './components/CategorySelector'
import ChallengeList from './components/ChallengeList'
import ChallengePlayPage from './ChallengePlayPage'
import GamesHeader from './components/GamesHeader'
import RewardedAdModal from '../ads/RewardedAdModal'
import NoHeartsPrompt from '../ads/NoHeartsPrompt'
import {
  fetchChallengeProgress,
  fetchPublishedCategories,
  fetchPublishedChallenges,
  startChallengeRun,
} from './catalog'
import { abandonChallengeRun, claimAdReward } from '../hearts/api'
import { useHearts } from '../hearts/HeartsContext'
import { friendlyError } from '../../lib/errors'
import { ALL_CATEGORY_ID, DAILY_CATEGORY_ID, type ChallengeResult, type GameCategory, type GameChallenge } from './data'
import './games.css'

// Used for the play screen's header when the daily challenge opens before the categories have loaded.
const DAILY_FALLBACK_CATEGORY: GameCategory = { id: DAILY_CATEGORY_ID, name: 'التحديات اليومية' }
const ALL_CATEGORY: GameCategory = { id: ALL_CATEGORY_ID, name: 'الكل' }

/**
 * The menu order: "all" (every challenge, newest first) first, then the daily category (pinned), then the rest.
 * The rest keep the database order for now; later they can be ordered by trending or new.
 */
function arrangeCategories(rows: GameCategory[]): GameCategory[] {
  const daily = rows.filter((category) => category.id === DAILY_CATEGORY_ID)
  const others = rows.filter((category) => category.id !== DAILY_CATEGORY_ID)
  return [ALL_CATEGORY, ...daily, ...others]
}

type GamesPageProps = {
  onNavigate: (page: AppPage) => void
  /** Today's daily challenge picked on the home screen; it is started as soon as the categories are loaded. */
  dailyToStart?: GameChallenge | null
  /** Called once the daily challenge has been taken over, so the home screen's choice is not used again. */
  onDailyStartHandled?: () => void
}

function GamesPage({ onNavigate, dailyToStart = null, onDailyStartHandled }: GamesPageProps) {
  const [categories, setCategories] = useState<GameCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [challenges, setChallenges] = useState<GameChallenge[]>([])
  const [challengesLoading, setChallengesLoading] = useState(false)
  const [challengesError, setChallengesError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [activeChallenge, setActiveChallenge] = useState<GameChallenge | null>(null)
  const [activeRunId, setActiveRunId] = useState<string | null>(null)
  // The newest run that is open. A retry inside the play page starts a new run without changing `activeRunId`
  // (changing it would reload the whole play page), so leaving abandons this one.
  const latestRunId = useRef<string | null>(null)
  const [startingChallenge, setStartingChallenge] = useState(false)
  const [startError, setStartError] = useState('')
  const [challengeAwaitingHeart, setChallengeAwaitingHeart] = useState<GameChallenge | null>(null)
  const [watchingHeartAd, setWatchingHeartAd] = useState(false)
  const [challengeResults, setChallengeResults] = useState<Record<string, ChallengeResult>>({})
  const { adjustHearts, applyHearts } = useHearts()
  const startPending = useRef(false)
  const dailyStartHandled = useRef(false)
  // True from the moment the home screen's daily button is tapped until the challenge has started (or failed),
  // so the challenge list is never shown in between.
  const [startingDaily, setStartingDaily] = useState(dailyToStart !== null)
  const selectedCategory = categories.find((category) => category.id === selectedCategoryId) ?? null
  // The play screen shows the challenge's own category (the daily one when started from the home screen).
  const activeCategory = activeChallenge
    ? categories.find((category) => category.id === activeChallenge.categoryId)
      ?? (activeChallenge.categoryId === DAILY_CATEGORY_ID ? DAILY_FALLBACK_CATEGORY : selectedCategory)
    : null
  const displayedChallenges = challenges.map((challenge) => ({
    ...challenge,
    result: challengeResults[challenge.id],
  }))

  useEffect(() => {
    let current = true
    setCategoriesLoading(true)
    setCategoriesError('')

    fetchPublishedCategories()
      .then((rows) => {
        if (!current) return
        const arranged = arrangeCategories(rows)
        setCategories(arranged)
        setSelectedCategoryId((selectedId) =>
          selectedId && arranged.some((category) => category.id === selectedId)
            ? selectedId
            : ALL_CATEGORY_ID,
        )
      })
      .catch((error: unknown) => {
        if (current) setCategoriesError(friendlyError(error, 'تعذّر تحميل الفئات.'))
      })
      .finally(() => {
        if (current) setCategoriesLoading(false)
      })

    return () => { current = false }
  }, [refreshKey])

  useEffect(() => {
    let current = true
    fetchChallengeProgress()
      .then((progress) => { if (current) setChallengeResults(progress) })
      .catch((error: unknown) => {
        if (current) console.error('Could not load challenge progress:', error)
      })
    return () => { current = false }
  }, [refreshKey])

  useEffect(() => {
    if (!selectedCategoryId) {
      setChallenges([])
      return
    }

    let current = true
    setChallengesLoading(true)
    setChallengesError('')
    setChallenges([])

    fetchPublishedChallenges(selectedCategoryId)
      .then((rows) => { if (current) setChallenges(rows) })
      .catch((error: unknown) => {
        if (current) setChallengesError(friendlyError(error, 'تعذّر تحميل التحديات.'))
      })
      .finally(() => { if (current) setChallengesLoading(false) })

    return () => { current = false }
  }, [selectedCategoryId, refreshKey])

  // Opened from the home screen's daily challenge button: start that challenge straight away,
  // without waiting for the categories to load.
  useEffect(() => {
    if (!dailyToStart || dailyStartHandled.current) return
    dailyStartHandled.current = true
    onDailyStartHandled?.()
    // Back from the challenge lands on the daily category, where the earlier days are.
    setSelectedCategoryId(DAILY_CATEGORY_ID)
    // handleStartChallenge never throws: it shows its own error, or the no-hearts prompt, on the games page.
    void handleStartChallenge(dailyToStart).finally(() => setStartingDaily(false))
  }, [dailyToStart, onDailyStartHandled])

  // Shows the play page for a run that has already started (and cost a heart) on the server.
  function openRun(runId: string, challenge: GameChallenge) {
    latestRunId.current = runId
    setActiveRunId(runId)
    setActiveChallenge(challenge)
  }

  // The check marks on the challenge cards. A failed refresh must never undo a run that has already started,
  // so it is not waited for and its errors are ignored (the marks update the next time the list loads).
  function refreshChallengeResults() {
    // Merged under what is already shown, so a result recorded in the meantime is not overwritten by older data.
    fetchChallengeProgress().then((progress) => setChallengeResults((current) => ({ ...progress, ...current }))).catch((error: unknown) => {
      console.error('Could not refresh challenge progress:', error)
    })
  }

  async function handleStartChallenge(challenge: GameChallenge) {
    if (startPending.current) return
    startPending.current = true
    setStartingChallenge(true)
    setStartError('')
    try {
      const runId = await startChallengeRun(challenge.id, crypto.randomUUID())
      if (!runId) {
        applyHearts(0)
        setChallengeAwaitingHeart(challenge)
        return
      }
      // Starting a challenge takes a heart. The hearts are not read from the server here: that read
      // closes every open run, including the one just started. They are refreshed when the run ends.
      adjustHearts(-1)
      openRun(runId, challenge)
      refreshChallengeResults()
    } catch (error) {
      setStartError(friendlyError(error, 'تعذّر بدء التحدي.'))
    } finally {
      startPending.current = false
      setStartingChallenge(false)
    }
  }

  async function rewardHeartAndResumeChallenge(sessionId: string) {
    const challenge = challengeAwaitingHeart
    if (!challenge) throw new Error('لم يتم اختيار تحدٍّ.')
    applyHearts(await claimAdReward(sessionId))
    const runId = await startChallengeRun(challenge.id, crypto.randomUUID())
    if (!runId) throw new Error('تعذّر بدء التحدي بعد إضافة القلب.')
    adjustHearts(-1) // no server read here, it would close the run just started
    openRun(runId, challenge)
    refreshChallengeResults()
    setChallengeAwaitingHeart(null)
    setWatchingHeartAd(false)
  }

  // A won challenge keeps its won mark; anything else takes the new result.
  function recordResult(challengeId: string, result: ChallengeResult) {
    setChallengeResults((currentResults) => ({
      ...currentResults,
      [challengeId]: currentResults[challengeId] === 'won' ? 'won' : result,
    }))
  }

  function leaveActiveRun() {
    const runToAbandon = latestRunId.current ?? activeRunId
    if (runToAbandon) {
      void abandonChallengeRun(runToAbandon).catch((error: unknown) => {
        console.error('Could not abandon challenge run:', error)
      })
    }
    latestRunId.current = null
    // Leaving an unfinished run counts as a loss on the server, so show it on the card straight away.
    // A run that already ended keeps its result (a loss stays lost, a win stays won).
    if (activeChallenge) recordResult(activeChallenge.id, 'lost')
    setActiveChallenge(null)
    setActiveRunId(null)
  }

  if (startingDaily) {
    return (
      <main className="games-page games-page--loading" lang="ar" dir="rtl">
        <p className="catalog-status" role="status">جارٍ فتح تحدي اليوم…</p>
      </main>
    )
  }

  if (activeChallenge && activeCategory) {
    return (
      <ChallengePlayPage
        key={activeRunId}
        challenge={activeChallenge}
        category={activeCategory}
        runId={activeRunId!}
        onBack={leaveActiveRun}
        onNavigate={(page) => { leaveActiveRun(); onNavigate(page) }}
        onResult={recordResult}
        onRunChange={(runId) => { latestRunId.current = runId }}
      />
    )
  }

  return (
    <main className="games-page" lang="ar" dir="rtl">
      <div className="games-page__content games-page__content--main">
        <GamesHeader
          title="ابدأ اللعب"
          subtitle="اختر فئة وبعدين التحدي"
          mascotSrc="/assets/games-mascot.png"
        />
        {categoriesLoading ? (
          <p className="catalog-status" role="status">جارٍ تحميل الفئات…</p>
        ) : categoriesError ? (
          <div className="catalog-error" role="alert">
            <span>{categoriesError}</span>
            <button className="text-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>إعادة المحاولة</button>
          </div>
        ) : categories.length === 0 ? (
          <p className="catalog-status">لا توجد فئات منشورة حالياً.</p>
        ) : (
          <CategorySelector
            categories={categories}
            selectedCategoryId={selectedCategoryId ?? ''}
            onSelectCategory={setSelectedCategoryId}
          />
        )}
        <section className="challenge-section" aria-labelledby="challenge-category-title">
          <div className="challenge-heading">
            <h2 id="challenge-category-title">{selectedCategory?.name ?? 'التحديات'}</h2>
            <div className="challenge-heading__tools">
              <span>{challenges.length} تحديات</span>
              {categories.length > 1 && (
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setShowAllCategories(true)}
                >عرض جميع الفئات</button>
              )}
            </div>
          </div>
          {challengesLoading ? (
            <p className="catalog-status" role="status">جارٍ تحميل التحديات…</p>
          ) : challengesError ? (
            <div className="catalog-error" role="alert">
              <span>{challengesError}</span>
              <button className="text-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>إعادة المحاولة</button>
            </div>
          ) : (
            <>
              {startError && <div className="catalog-error" role="alert">{startError}</div>}
              {startingChallenge && <p className="catalog-status" role="status">جارٍ بدء التحدي…</p>}
              <ChallengeList
                challenges={displayedChallenges}
                disabled={startingChallenge}
                onSelectChallenge={handleStartChallenge}
              />
            </>
          )}
        </section>
      </div>
      <BottomNavigation activePage="games" onNavigate={onNavigate} />
      {showAllCategories && (
        <CategoryFilterDialog
          categories={categories}
          onClose={() => setShowAllCategories(false)}
          onSelect={(categoryId) => {
            if (categoryId) setSelectedCategoryId(categoryId)
            setShowAllCategories(false)
          }}
          selectedId={selectedCategoryId}
          showAllOption={false}
        />
      )}
      {challengeAwaitingHeart && !watchingHeartAd && (
        <NoHeartsPrompt
          onClose={() => setChallengeAwaitingHeart(null)}
          onWatchAd={() => setWatchingHeartAd(true)}
        />
      )}
      {challengeAwaitingHeart && watchingHeartAd && (
        <RewardedAdModal
          onClose={() => { setWatchingHeartAd(false); setChallengeAwaitingHeart(null) }}
          onReward={rewardHeartAndResumeChallenge}
        />
      )}
    </main>
  )
}

export default GamesPage
