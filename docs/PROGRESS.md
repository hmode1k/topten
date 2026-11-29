# Project progress

## Done

- Project setup: React, Vite and TypeScript starter files and installed packages.

## Done

- Home screen: responsive Arabic pixel-art layout, mascot, sign-in/profile control, two home actions, leaderboard preview and bottom navigation.

### Home screen commits

1. `17b486c` — `docs(home): plan the home screen slice`
2. `502cb92` — `feat(home): build Arabic pixel-art home screen`
3. `6a2fe7b` — `fix(home): fit home screen to viewport`
4. `be8f9b0` — `fix(home): shrink mascot artwork`
5. `cb8843d` — `fix(home): balance mascot and home layout`
6. `447a722` — `fix(home): inset central panel and regroup actions`

## Left

- Games and challenge selection: `docs/plans/games-page.md` created; implementation underway.
- Add later screens one design at a time.

## Known issues

- The lint command is skipped at the user's request due to existing lint errors.
- Sign-in is not connected to an authentication provider yet.
- Tests and a standalone `typecheck` script are not configured in `package.json`.

## Noticed

- The existing starter was missing `src/App.tsx`; the home screen now supplies it.
