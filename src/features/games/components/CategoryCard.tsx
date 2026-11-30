import type { GameCategory } from '../data'

type CategoryCardProps = {
  category: GameCategory
  selected?: boolean
  onSelect?: (categoryId: string) => void
}

function CategoryCard({ category, selected = false, onSelect }: CategoryCardProps) {
  return (
    <button
      className={`category-card${selected ? ' is-selected' : ''}`}
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect?.(category.id)}
    >
      <span className="category-card__name">{category.name}</span>
    </button>
  )
}

export default CategoryCard
