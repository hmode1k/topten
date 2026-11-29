import CategoryCard from './CategoryCard'
import type { GameCategory } from '../data'

type CategorySelectorProps = {
  categories: GameCategory[]
  selectedCategoryId: string
  onSelectCategory: (categoryId: string) => void
}

function CategorySelector({ categories, selectedCategoryId, onSelectCategory }: CategorySelectorProps) {
  return (
    <nav className="category-selector" aria-label="اختيار الفئة">
      {categories.map((category) => (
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
