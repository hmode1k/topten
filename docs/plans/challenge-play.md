# Challenge Play page plan

## Goal

Build the Arabic, right-to-left challenge screen from `design/04-challenge-play.png`. Selecting an available challenge from the Games page opens this UI-only screen; guessing and answer state remain unimplemented.

## Scope

- Reuse the Games header and shared bottom navigation.
- Show the selected challenge title, found count, five attempt markers, ten numbered answer placeholders, and a guess input/button.
- Add a back action that returns to the Games challenge list.
- Keep challenge content data-driven from the selected challenge and category.

## Files

- `src/features/games/ChallengePlayPage.tsx`: challenge screen composition.
- `src/features/games/components/`: attempts, answer slots, and guess form.
- `src/features/games/GamesPage.tsx`: selected-challenge navigation.
- `src/features/games/games.css`: screen and component styles.
- `design/04-challenge-play.png`: supplied design reference.

## Verification

- Run the production build.
- Skip tests, lint and the dev server at the user's request.

## Progress

- [x] Save the design reference and record this plan.
- [x] Make available challenge cards open the screen.
- [x] Build the reusable challenge UI components.
- [x] Match the reference and run the production build.

## Result

- Available challenges open the play UI and the category button returns to the challenge list.
- The guessing control is intentionally presentational; no answers are accepted or scored yet.
- `npm.cmd run build` passes. Tests, lint, and the dev server were skipped.
