# Daily challenge opens directly from the home button

## Problem
Tapping "تحدي اليوم" switches to the Games page, waits for the categories to load, and only then
starts the challenge, so the player briefly sees the challenge list.

## Behavior
- [x] Tapping the button shows a short loading screen ("جارٍ فتح تحدي اليوم…") and then the challenge itself. The list is never shown.
- [x] The challenge starts without waiting for the categories to load.
- [x] If it cannot start (no hearts, or an error), the Games page appears with the usual no-hearts prompt or error message.
- [x] Back from the challenge still lands on the daily category.

## Files
- `src/features/games/GamesPage.tsx` only. No database, auth or dependency changes.

## Pieces
1. [x] Plan (this file).
2. [x] Start the daily on mount, show the loading screen, and use a fallback "daily" category for the play screen header.
3. [x] Progress note.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: tap the home daily button and check the list never flashes.

## Questions
- None.
