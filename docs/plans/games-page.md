# Games and challenge selection

## User-facing behavior

- Open the game selection page from the home page's “ابدأ اللعب” button or the bottom “الألعاب” navigation item.
- Show a small set of category cards across the top, with the selected category highlighted and its challenge count.
- Open a separate all-categories page from a “عرض جميع الفئات” button; selecting an available category returns to its challenge list.
- Render challenges from typed data, with six visible in the initial Minecraft sample and a scrollable list for additional items.
- Keep unavailable categories and challenges visible with their status labels, but disable them.
- Keep the bottom navigation available and mark Games as active on both game-selection pages.

## Components and files

- `src/App.tsx`: small in-app page switcher and selected-category state.
- `src/components/AccountControl.tsx`, `src/components/BottomNavigation.tsx`: reusable shared controls.
- `src/features/home/HomePage.tsx`: extracted home page with navigation callbacks.
- `src/features/games/data.ts`: typed category and challenge sample data, ready to be replaced by a Supabase repository later.
- `src/features/games/components/`: page header, category cards/selector, challenge list/cards, and all-categories page.
- `src/features/games/GamesPage.tsx`: composes category selection and challenge list.
- `src/features/games/games.css`: page and component styles for the supplied design.
- `design/02-games.png`: supplied design reference.

## Data and migrations

- Use local typed sample data only; no Supabase client, table, migration, authentication change or new dependency in this slice.
- Model category and challenge IDs, labels, availability, difficulty, descriptions and category membership so a later Supabase adapter can replace the sample source.

## Small pieces

1. Save the supplied design reference and record this plan.
2. Extract reusable home/navigation components and route Start playing and Games to the game-selection page.
3. Add typed sample categories and challenges with reusable category and challenge components.
4. Add the all-categories page, show-all action and scrollable challenge area.
5. Compare the finished page with the reference and run the production build.

## Verification

- Run `npm run build` after each implementation piece.
- Review the game page and all-categories interaction in the local browser.
- Skip lint as requested by the user. No test script is configured in the project, and no tests are planned for this visual slice.

## Questions

- None blocking. The sample records use the category labels and six Minecraft challenge titles/descriptions visible in the image. Replace them with Supabase-backed data in a later integration step.

## Progress

- [x] Plan created.
- [x] Reusable navigation and screen routing.
- [x] Typed sample data and reusable category/challenge components.
- [x] All-categories view and scrollable challenge list.
- [x] Final visual review and build.

## Result

- `npm run build` passed.
- In the 720px browser preview, Start playing and the Games tab both opened the page, all six sample challenges were visible, and Show all categories opened the category directory.
- Categories and challenges currently come from typed sample records in `src/features/games/data.ts`; Supabase remains a later integration step.
- Lint was skipped at the user's request. No tests were run.

## Follow-up: card cleanup

- [x] Slightly reduce the games header and mascot sizing.
- [x] Remove category and challenge availability labels while keeping status data for availability behavior.
- [x] Place the challenge number badge before its title in RTL order and render it with a pixel grid and stepped edges.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `b84362a` (`fix(games): clean up category and challenge cards`).

## Follow-up: focused games mascot

- [x] Create a games-only sprite from the existing mascot with the message bubble removed and pupils shifted downward toward the challenge list.
- [x] Keep the home and all-categories headers on the original mascot.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `0a9bbc9` (`feat(games): add focused mascot variant`).

## Follow-up: mascot and badge spacing

- [x] Slightly enlarge the games mascot.
- [x] Reserve the challenge badge width, inset and gap so card titles do not overlap it.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `7af5684` (`fix(games): space badge and challenge titles`).

## Follow-up: placeholder category content

- [x] Add three additional Minecraft challenges and three each for GTA 6 and Roblox.
- [x] Make GTA 6 and Roblox selectable so their sample challenge lists can be previewed; keep Fortnite coming soon.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `0074b28` (`feat(games): add placeholder category challenges`).

## Follow-up: challenge result states

- [x] Keep unplayed cards on the default dark border and show a pointer cursor on hover.
- [x] Add green check and border for wins, and red X and border for losses.
- [x] Add sample outcomes as static data fields for later database replacement.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `dc9288a` (`feat(games): show challenge completion results`).

## Follow-up: badge state colors

- [x] Make unplayed badges gray regardless of challenge availability.
- [x] Reserve green badges for wins and red badges for losses.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `f3da76d` (`fix(games): keep unplayed badges gray`).
