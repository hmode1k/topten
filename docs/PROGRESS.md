# Project progress

## Done

- Project setup: React, Vite and TypeScript starter files and installed packages.

- Shared bottom navigation: one component and stylesheet across Home, Games, and How to Play, with a green active border (`6b9de23`).

- Home screen: responsive Arabic pixel-art layout, mascot, sign-in/profile control, two home actions, leaderboard preview and bottom navigation.

### Home screen commits

1. `17b486c` — `docs(home): plan the home screen slice`
2. `502cb92` — `feat(home): build Arabic pixel-art home screen`
3. `6a2fe7b` — `fix(home): fit home screen to viewport`
4. `be8f9b0` — `fix(home): shrink mascot artwork`
5. `cb8843d` — `fix(home): balance mascot and home layout`
6. `447a722` — `fix(home): inset central panel and regroup actions`

- `672c7ec` — `fix(home): match games navigation layout`

- `bc5169d` — `fix(home): refine cabinet proportions and title`

- Games and challenge selection: reusable category/challenge components, four sample categories, six sample challenges, a show-all page, and a scrollable challenge list.

### Games page commits

1. `97b790b` — `docs(games): plan category and challenge selection`
2. `8e5f200` — `feat(games): route home actions to game screen`
3. `9925a69` — `feat(games): add category and challenge selection`

4. `b84362a` — `fix(games): clean up category and challenge cards`

5. `0a9bbc9` — `feat(games): add focused mascot variant`

6. `7af5684` — `fix(games): space badge and challenge titles`

7. `0074b28` — `feat(games): add placeholder category challenges`

8. `dc9288a` — `feat(games): show challenge completion results`

9. `f3da76d` — `fix(games): keep unplayed badges gray`

- How to Play page: responsive three-step cards, sample answer/feedback visuals, stats, CTA, and navigation route.

### How to Play commits

1. `8cdc2c9` — `docs(how-to-play): plan instruction page`
2. `b8df591` — `feat(how-to-play): build instruction page`
3. `aa96e8d` — `style(how-to-play): use game mascot and pixel font`
4. `39d3330` — `revert(how-to-play): restore original font`

## Left

- Challenge play screen: available challenge cards open a UI-only screen with the shared Games header/navigation, five attempt markers, ten answer slots, and a nonfunctional guess input.
- Add later screens one design at a time.

## Known issues

- The lint command is skipped at the user's request due to existing lint errors.
- Sign-in is not connected to an authentication provider yet.
- Games categories and challenges are sample data; Supabase integration is still pending.
- Tests and a standalone `typecheck` script are not configured in `package.json`.

## Noticed

- The existing starter was missing `src/App.tsx`; the home screen now supplies it.
