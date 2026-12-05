# Category row: one row of 4

## Problem
With the daily category added there are five categories, so the 4-column category row wraps to two rows
and pushes the Games page past one screen.

## Behavior
- [x] The category row on the Games page shows at most 4 categories, in one row, no scrolling.
- [x] The rest are reached through "عرض جميع الفئات" (unchanged).
- [x] If the selected category is not among the first 4, it is shown first and the next 3 follow it.
- [x] If it is among the first 4, the row does not change when it is selected.
- [x] The daily category is not pinned; it takes its normal place in the order.

## Files
- `src/features/games/components/CategorySelector.tsx` only. No CSS, database, auth or dependency changes.

## Pieces
1. [x] Plan (this file).
2. [x] Cap the row at 4 and move an outside selection to the front.
3. [x] Progress note.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: open the Games page (one row), pick a category from "all categories" that is not in the row (it appears first),
  and tap the daily button on the home screen (the daily category appears first).

## Questions
- None. Order of categories is still `sort_order`; ranking comes later.
