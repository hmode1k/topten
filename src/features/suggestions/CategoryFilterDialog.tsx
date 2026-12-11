import { useDialogFocus } from '../../lib/useDialogFocus'
import type { GameCategory } from '../games/data'

type CategoryFilterDialogProps = {
  categories: GameCategory[]
  selectedId: string | null
  onSelect: (categoryId: string | null) => void
  onClose: () => void
}

/** All the categories in one list, to filter the suggestions by one of them (or show all). */
function CategoryFilterDialog({ categories, selectedId, onSelect, onClose }: CategoryFilterDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()

  return (
    <div
      className="auth-overlay"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      role="presentation"
    >
      <section
        ref={dialogRef}
        aria-labelledby="category-filter-title"
        aria-modal="true"
        className="auth-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <div className="auth-welcome">
          <h2 id="category-filter-title">كل الفئات</h2>
          <div className="suggest-categories suggest-categories--tall">
            <button
              aria-pressed={selectedId === null}
              className={`suggest-categories__option${selectedId === null ? ' is-selected' : ''}`}
              onClick={() => onSelect(null)}
              type="button"
            >
              الكل
            </button>
            {categories.map((category) => (
              <button
                aria-pressed={selectedId === category.id}
                className={`suggest-categories__option${selectedId === category.id ? ' is-selected' : ''}`}
                key={category.id}
                onClick={() => onSelect(category.id)}
                type="button"
              >
                {category.name}
              </button>
            ))}
          </div>
          <button className="auth-secondary" onClick={onClose} type="button">
            إغلاق
          </button>
        </div>
      </section>
    </div>
  )
}

export default CategoryFilterDialog
