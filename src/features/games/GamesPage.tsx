import { useState } from 'react'
import BottomNavigation, { type AppPage } from '../../components/BottomNavigation'
import AllCategoriesPage from './components/AllCategoriesPage'
import CategorySelector from './components/CategorySelector'
import ChallengeList from './components/ChallengeList'
import ChallengePlayPage from './ChallengePlayPage'
import GamesHeader from './components/GamesHeader'
import { categories, getChallengesForCategory, type ChallengeResult, type GameChallenge } from './data'
import './games.css'

type GamesPageProps = {
  onNavigate: (page: AppPage) => void
}

function GamesPage({ onNavigate }: GamesPageProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState('minecraft')
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [activeChallenge, setActiveChallenge] = useState<GameChallenge | null>(null)
  const [challengeResults, setChallengeResults] = useState<Record<string, ChallengeResult>>({})
  const selectedCategory = categories.find((category) => category.id === selectedCategoryId) ?? categories[0]
  const challenges = getChallengesForCategory(selectedCategory.id).map((challenge) => ({
    ...challenge,
    result: challengeResults[challenge.id] ?? challenge.result,
  }))

  if (showAllCategories) {
    return (
      <AllCategoriesPage
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onBack={() => setShowAllCategories(false)}
        onSelectCategory={(categoryId) => {
          setSelectedCategoryId(categoryId)
          setShowAllCategories(false)
        }}
        onNavigate={onNavigate}
      />
    )
  }

  if (activeChallenge) {
    return (
      <ChallengePlayPage
        challenge={activeChallenge}
        category={selectedCategory}
        onBack={() => setActiveChallenge(null)}
        onNavigate={onNavigate}
        onResult={(challengeId, result) => {
          setChallengeResults((currentResults) => ({
            ...currentResults,
            [challengeId]: currentResults[challengeId] === 'won' ? 'won' : result,
          }))
        }}
      />
    )
  }

  return (
    <main className="games-page" lang="ar" dir="rtl">
      <div className="games-page__content games-page__content--main">
        <GamesHeader
          title="ابدأ اللعب"
          subtitle="اختر لعبة وبعدين التحدي"
          mascotSrc="/assets/games-mascot.png"
        />
        <CategorySelector
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
        />
        <section className="challenge-section" aria-labelledby="challenge-category-title">
          <div className="challenge-heading">
            <h2 id="challenge-category-title">{selectedCategory.name}</h2>
            <div className="challenge-heading__tools">
              <span>{challenges.length} تحديات</span>
              <button
                className="text-button"
                type="button"
                onClick={() => setShowAllCategories(true)}
              >
                عرض جميع الفئات
              </button>
            </div>
          </div>
          <ChallengeList challenges={challenges} onSelectChallenge={setActiveChallenge} />
        </section>
      </div>
      <BottomNavigation activePage="games" onNavigate={onNavigate} />
    </main>
  )
}

export default GamesPage
