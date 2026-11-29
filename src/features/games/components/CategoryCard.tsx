import type { GameCategory } from '../data'

type CategoryCardProps = {
  category: GameCategory
  selected?: boolean
  onSelect?: (categoryId: string) => void
}

function CategoryCard({ category, selected = false, onSelect }: CategoryCardProps) {
  const unavailable = category.status !== 'available'

  return (
    <button
      className={`category-card category-card--${category.status}${selected ? ' is-selected' : ''}`}
      type="button"
      disabled={unavailable}
      aria-pressed={selected}
      onClick={() => onSelect?.(category.id)}
    >
      <span className="category-card__name">{category.name}</span>
      <span className="category-card__status">{category.statusLabel}</span>
    </button>
  )
}

export default CategoryCard
