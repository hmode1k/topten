import { useMemo, useState } from 'react'
import { useDialogFocus } from '../../lib/useDialogFocus'
import type { GameCategory } from '../games/data'
import './suggestions.css'

type CategoryFilterDialogProps = {
  categories: GameCategory[]
  selectedId: string | null
  onSelect: (categoryId: string | null) => void
  onClose: () => void
  /** Adds an "all" choice that selects null. Off when the list already has its own "all" category. */
  showAllOption?: boolean
}

/** All the categories in one searchable list window. Used by the suggestions filter and the games menu. */
function CategoryFilterDialog({ categories, selectedId, onSelect, onClose, showAllOption = true }: CategoryFilterDialogProps) {
  const dialogRef = useDialogFocus<HTMLElement>()
  const [query, setQuery] = useState('')
  const shown = useMemo(() => {
    const text = query.trim().toLowerCase()
    return text ? categories.filter((category) => category.name.toLowerCase().includes(text)) : categories
  }, [categories, query])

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
        className="auth-dialog category-filter-dialog"
        dir="rtl"
        lang="ar"
        role="dialog"
      >
        <div className="auth-welcome">
          <h2 id="category-filter-title">كل الفئات</h2>
          <input
            aria-label="ابحث عن فئة"
            autoComplete="off"
            className="category-filter-dialog__search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث عن فئة…"
            type="search"
            value={query}
          />
          <div className="suggest-categories suggest-categories--tall">
            {showAllOption && !query.trim() && (
              <button
                aria-pressed={selectedId === null}
                className={`suggest-categories__option${selectedId === null ? ' is-selected' : ''}`}
                onClick={() => onSelect(null)}
                type="button"
              >
                الكل
              </button>
            )}
            {shown.length === 0 && <p className="suggest-categories__empty">لا توجد فئة بهذا الاسم.</p>}
            {shown.map((category) => (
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
