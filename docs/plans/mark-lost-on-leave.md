# Mark a challenge as lost when the player leaves it unfinished

## Problem
Leaving an unfinished run (back button, nav, "اطلع وخسّر قلب") counts as a loss on the server, but the
challenge card is not updated until the list reloads from the server (for example when another
challenge is started). So the first such loss shows no red border or X; it appears only on the next attempt.

## Behavior
- [x] Leaving an unfinished run marks the challenge as lost on its card straight away (red border and X).
- [x] A challenge already won keeps its won mark.
- [x] A challenge lost by using up the 5 strikes is unchanged (it was already marked straight away).

## Files
- `src/features/games/GamesPage.tsx` only. No database, auth or dependency changes.

## Pieces
1. [x] Plan (this file).
2. [x] Mark the card as lost when a run is left; share one helper with the existing result handler.
3. [x] Progress note.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: start a challenge, leave it (back, then "اطلع وخسّر قلب"), and check the card is red with an X at once.

## Questions
- None.
