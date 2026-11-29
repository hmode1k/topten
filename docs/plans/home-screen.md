# Home screen

## User-facing behavior

- Show the Arabic Top 10 home screen in a responsive, pixel-art layout.
- Let the player choose “ابدأ اللعب” (Start playing) or “تحدي اليوم” (Today’s challenge).
- Show an empty leaderboard preview and Arabic bottom navigation matching the design.
- Show the supplied sign-in artwork in the upper corner; allow a supplied profile photo to replace it after sign-in.

## Components and files

- `src/App.tsx`: home screen structure, navigation and account control.
- `src/App.css`, `src/index.css`: pixel-art visuals, responsive layout and RTL setup.
- `public/assets/mascot.png`, `public/assets/login-button.png`: supplied artwork.
- `index.html`: Arabic document language and page title.

## Data and migrations

- No data integration or database changes for this static screen.
- Account control accepts an optional image URL for the future signed-in state; authentication is outside this slice.

## Small pieces

1. Create the project plan and progress log.
2. Build the responsive cabinet frame and background.
3. Add the mascot hero, Arabic action buttons and leaderboard preview.
4. Add accessible bottom navigation and sign-in/profile control.
5. Update document metadata and review the finished slice against the supplied design.

## Verification

- Run `npm run build` after implementation.
- Lint is intentionally skipped per the user’s request because the lint setup is currently causing errors.
- No component or browser tests are in the current scripts; the user asked to work without the failing TypeScript lint setup.

## Questions

- None blocking. The top-right corner is used for sign-in, and the profile photo will replace that control when provided.

## Progress

- [x] Plan created.
- [x] Cabinet frame and background.
- [x] Home screen content.
- [x] Navigation and account control.
- [x] Final visual review and build.

## Result

- `npm run build` passed.
- Reviewed the page in the browser at a 720px viewport height; the full cabinet, actions, leaderboard and navigation fit without page scrolling.
- Follow-up sizing fix: `6a2fe7b` (`fix(home): fit home screen to viewport`).
- Follow-up visual adjustment: `be8f9b0` (`fix(home): shrink mascot artwork`) reduces the mascot to about half its previous visible size.
- Follow-up layout adjustment: `cb8843d` (`fix(home): balance mascot and home layout`) enlarges the mascot modestly and scales nearby text and controls to match.
- Panel spacing correction: `447a722` (`fix(home): inset central panel and regroup actions`) adds a purple inset around the dark hero panel and places the action buttons and leaderboard below it.
- The sign-in button is visual only for now; authentication can pass an `avatarUrl` to `AccountControl` to show a circular profile image.
- Lint was skipped at the user's request. No tests were run.

## Follow-up: cabinet and navigation spacing

- [x] Match the home screen navigation to the wide bottom navigation used on the games page.
- [x] Narrow the cabinet, leave a clear gap above the navigation, and remove the corner stud decorations.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `672c7ec` (`fix(home): match games navigation layout`).

## Follow-up: cabinet finish

- [x] Narrow the cabinet and reduce empty space around the mascot.
- [x] Enlarge and outline the title, round the panels, and remove the light outer outline.
- [x] Refine the cabinet's bottom edge while keeping the bottom navigation unchanged.
- [x] Production build passed; tests and the dev server were skipped at the user's request.
- Code commit: `bc5169d` (`fix(home): refine cabinet proportions and title`).
