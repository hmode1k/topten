# How to Play page plan

## Goal

Build the Arabic, right-to-left How to Play screen from `design/03-how-to-play.png`. The page explains the three challenge steps, shows the 10 answer slots and five attempts, and keeps the shared wide bottom navigation.

## Scope

- Add a routed How to Play screen reachable from the bottom navigation on every page.
- Use reusable header, instruction-step, and stats components.
- Keep step examples decorative and the start button linked to the Games page.
- Leave home and games layouts unchanged.

## Files

- `src/features/how-to-play/HowToPlayPage.tsx`: page composition and CTA.
- `src/features/how-to-play/components/`: reusable header, step cards and stat cards.
- `src/features/how-to-play/how-to-play.css`: page-specific responsive layout.
- `src/App.tsx` and shared navigation/page prop types: route the screen.
- `design/03-how-to-play.png`: supplied design reference.

## Verification

- Run the production build.
- Skip tests, lint and the dev server at the user's request.

## Progress

- [x] Save the design reference and record this plan.
- [x] Add route and navigation entry.
- [x] Build the reusable instruction cards and stats.
- [x] Match the reference and run the production build.

## Result

- Three responsive instruction cards show the answer slots, a sample guess, and correct/incorrect feedback.
- The stats strip and start button match the supplied design; the button opens Games.
- The shared bottom navigation can now open How to Play.
- Production build passed. Tests, lint and dev server were skipped at the user's request.
- Code commit: `b8df591` (`feat(how-to-play): build instruction page`).

## Follow-up: mascot and typography

- [x] Use the games-page mascot variant.
- [x] Apply a bundled Arabic pixel font with its OFL license and simplify card edges.
- [x] Production build passed; tests, lint and the dev server were skipped at the user's request.
- Code commit: `aa96e8d` (`style(how-to-play): use game mascot and pixel font`).

## Follow-up: restore original typography

- [x] Remove the bundled pixel font and restore the page's original inherited font.
- [x] Keep the games mascot and cleaner card edges.
- [x] Production build passed; tests, lint and the dev server were skipped at the user's request.
- Code commit: `39d3330` (`revert(how-to-play): restore original font`).
