import CategoryCard from './CategoryCard'
import type { GameCategory } from '../data'

// The row is one line of cards; the other categories are reached through "عرض جميع الفئات".
const MAX_VISIBLE_CATEGORIES = 4

type CategorySelectorProps = {
  categories: GameCategory[]
  selectedCategoryId: string
  onSelectCategory: (categoryId: string) => void
}

/** The categories to show: the first few, except that a selected category outside them takes the last place. */
function visibleCategories(categories: GameCategory[], selectedCategoryId: string): GameCategory[] {
  const firstFew = categories.slice(0, MAX_VISIBLE_CATEGORIES)
  const selected = categories.find((category) => category.id === selectedCategoryId)
  if (!selected || firstFew.includes(selected)) return firstFew
  const others = categories.filter((category) => category.id !== selected.id)
  return [...others.slice(0, MAX_VISIBLE_CATEGORIES - 1), selected]
}

function CategorySelector({ categories, selectedCategoryId, onSelectCategory }: CategorySelectorProps) {
  return (
    <nav className="category-selector" aria-label="اختيار الفئة">
      {visibleCategories(categories, selectedCategoryId).map((category) => (
        <CategoryCard
          category={category}
          key={category.id}
          selected={category.id === selectedCategoryId}
          onSelect={onSelectCategory}
        />
      ))}
    </nav>
  )
}

export default CategorySelector
