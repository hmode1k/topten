# Hearts countdown and player corner restyle

## Behavior
- [x] While at least one heart is missing, a timer (HH:MM:SS) next to the hearts in the top corner counts down to the full refill (12 hours after the first heart was lost).
- [x] When it reaches zero, the hearts are read again so the refill shows.
- [x] The corner is restyled: bigger avatar, vertically centered, name above hearts and timer.
- [x] Full hearts: no timer, as before.

## Files
- `src/features/hearts/HeartsContext.tsx`: `refillAt`, loss time kept in step with local changes.
- `src/components/PlayerStatusBar.tsx` and `src/App.css`: the corner.
- No database changes (the server already tracks `first_heart_lost_at`).

## Pieces
1. [x] Context exposes `refillAt`.
2. [x] Corner restyle and timer.
3. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: lose a heart, open home, check the timer; check a narrow phone width and a long name.

## Questions
- None.
