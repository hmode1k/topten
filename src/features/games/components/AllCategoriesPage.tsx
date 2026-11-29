import BottomNavigation, { type AppPage } from '../../../components/BottomNavigation'
import CategoryCard from './CategoryCard'
import GamesHeader from './GamesHeader'
import type { GameCategory } from '../data'

type AllCategoriesPageProps = {
  categories: GameCategory[]
  selectedCategoryId: string
  onBack: () => void
  onSelectCategory: (categoryId: string) => void
  onNavigate: (page: AppPage) => void
}

function AllCategoriesPage({
  categories,
  selectedCategoryId,
  onBack,
  onSelectCategory,
  onNavigate,
}: AllCategoriesPageProps) {
  return (
    <main className="games-page" lang="ar" dir="rtl">
      <div className="games-page__content games-page__content--directory">
        <div className="directory-heading">
          <GamesHeader title="جميع الفئات" subtitle="اختر اللعبة التي تريدها" />
          <button className="text-button text-button--back" type="button" onClick={onBack}>
            العودة للتحديات
          </button>
        </div>
        <div className="category-directory" aria-label="كل الفئات">
          {categories.map((category) => (
            <CategoryCard
              category={category}
              key={category.id}
              selected={category.id === selectedCategoryId}
              onSelect={onSelectCategory}
            />
          ))}
        </div>
      </div>
      <BottomNavigation activePage="games" layout="page" onNavigate={onNavigate} />
    </main>
  )
}

export default AllCategoriesPage
