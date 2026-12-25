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

- Rewarded ad hearts: code is wired in the working tree; apply the migration and deploy the Edge Function using `docs/rewarded-ad-hearts-deploy.md`. `npm run lint` is currently blocked because the installed Oxlint native binding is invalid on this machine. Generic VAST client events are not server-signed proof (details in the slice plan).
- Challenge play screen: available challenge cards open a UI-only screen with the shared Games header/navigation, five attempt markers, ten answer slots, and a nonfunctional guess input.
- Add later screens one design at a time.

## Known issues

- The lint command is skipped at the user's request due to existing lint errors.
- No automated tests yet (vitest and testing-library are installed but there is no `test` script or test files).
- Anonymous (guest) sign-ins are unlimited, so hearts can be reset with a new guest account. Postponed on purpose; fix is CAPTCHA (Turnstile) in Supabase Auth.
- Reloading the page during a challenge ends that run (the run id is not saved), and opening the home screen in another tab closes any open run.
- No security headers yet (CSP, frame-ancestors); depends on where the site is hosted.
- Supabase dashboard settings to check: only `public` is an exposed schema, Site URL and Redirect URLs list only the real domain, minimum password length is 8.
- Challenge answers are added directly in Supabase (not through migrations) so they stay out of the public repo. Only `minecraft-mobs` has demo answers in migrations.

### Security hardening commits (branch `fix/security-hardening`)

1. `chore(security)` — ignore `.env` files, add `.env.example`
2. `fix(game)` — guess limited to 80 characters (migration `202611300005`)
3. `fix(game)` — removed the `pagehide` handler that ended runs on tab switch
4. `fix(app)` — friendly screen when Supabase env vars are missing
5. `fix(auth)` — 8-character passwords, name length cap, guest upgrade message
6. `chore` — `typecheck` script and this file

## Noticed

- The existing starter was missing `src/App.tsx`; the home screen now supplies it.

## Profile page (branch `feat/profile-page`)

- Tap the player box on the home screen to open the profile. No bottom nav; a back button sits opposite the avatar and name.
- Stats come from the existing `challenge_progress` rows (no migration): played = sum of `games_played`, won = number of challenges with `has_won`, lost = sum of `losses`, win rate = won / played.
- Guests see a "progress not saved" notice and a button that opens the login/register dialog; real accounts see a log out button.
- "آخر الألعاب" is intentionally empty placeholders for now.
- Not run here (no network): `npm run typecheck`, `npm run build`, `npm test`.

## Remove ad diagnostics (branch `fix/remove-ad-diagnostics`)

- The green "تشخيص الإعلان" debug panel is gone from the rewarded ad modal. Failed ads still show the short red error line and log to the console.
- Commits: `fa0cb1a` docs(ads): plan removing the ad diagnostics panel; `b158d18` fix(ads): remove diagnostics panel from the ad modal; then the CSS cleanup and this docs update.
- Not run (skipped at the user's request): lint, typecheck, tests and build.
- The one-ad-heart-per-day limit was removed: run directly in Supabase, then the migration `202612030001` was edited in place (at the owner's request) so the files match the live database. The ad plan and deploy docs were updated too.
- Noticed: `src/features/hearts/api.ts` still maps the old "Daily ad reward limit reached." error text; it is harmless but now unused.

## Stats freeze after a win

- Migration `202612010001_freeze_stats_after_win.sql` adds a trigger: once a challenge is won (`has_won`), replays no longer change games, wins, losses or last result for it.
- Needs to be run in Supabase. Older losses already recorded after a win are not removed.

## Daily challenge (branch `feat/daily-challenge`)

- Migration `202612040001_daily_challenges.sql` needs to be run in Supabase: adds `challenges.daily_date`, the `daily` category, a read policy that hides today's and future dailies from the list, `get_today_challenge()`, and the once-only rule for today's daily in `start_challenge_run`. The day changes at midnight Damascus time.
- Home "تحدي اليوم" button opens today's challenge, shows a tick or x once played, and shows a short notice when already played, none scheduled, or on error.
- Past dailies appear in the "التحديات اليومية" category, newest first, with the date on each card. They follow the normal rules (replays allowed, stats frozen after a win), and their tick or x carries over from `challenge_progress`.
- Add dailies with the SQL template in `docs/adding-daily-challenges.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so none of this has been compiled yet.
- Noticed: a daily's own date is shown with the Arabic month name from the browser (`ar-SY`); check how it reads on the phone.
- Not done yet (planned for later): daily statistics on the profile page.

## Password reset (branch `feat/password-reset`)

- Login dialog: "نسيت كلمة السر؟" opens a form that sends Supabase's reset email (the link returns to the site). The message is the same whether or not the address has an account; too many requests show a wait message.
- Opening the email link shows a "new password" dialog (twice, at least 8 characters) before anything else; saving signs the player in, cancel signs out. Messages for an unchanged password and an expired link. Code: `src/lib/supabase.ts`, `src/auth/AuthContext.tsx`, `src/features/auth/PasswordRecoveryDialog.tsx`, `AuthDialog.tsx`, `App.tsx`. Plan: `docs/plans/password-reset.md`.
- Needs in Supabase: the site address in Authentication, URL Configuration. Until custom SMTP is set up (to-do item 3), the built-in sender only emails Supabase team members, at most 2 per hour, so test with the owner's own email.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.
- A link that has expired or was already used shows a notice (see below). Known gap: accounts created with Google have no password to reset.

## Volume slider

- Settings: a 0 to 100 slider replaces the sound switch; the result sound and video follow it (`soundSettings.ts`, `SettingsModal.tsx`, `ChallengePlayPage.tsx`). Details and limits (iOS, ads): `docs/plans/volume-slider.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Challenge screen on phones

- `src/mobile.css` (phone widths only): the answer slots have a fixed height of 46px (they stretched to 54-83px to fill the screen), slightly smaller number box and text, so the guess box moves up and no longer sits behind the bottom nav. Checked in a Chromium test page at 360x740 (guess box was 547-654 and overlapped the nav at 645; now 421-527), 390x844, 360x640 and 412x915.

## How to play on phones

- `src/mobile.css` (phone widths only): the three step boxes take only the height they need (they used to stretch to fill the screen), the examples fit inside them with proper padding, and there is room for the start button above the bottom nav. Checked by rendering the page's markup and styles at 360x740, 390x844, 412x915 and 360x640 (Chromium test page): the button clears the nav on all of them.
- All screen sizes (`how-to-play.css`): the start button now has its own green colors (the shared button colors only exist on the home screen, so it was uncolored).

## Difficulty colors

- The difficulty squares on challenge cards are green (easy), yellow (medium) or red (hard), on phone and PC (`ChallengeCard.tsx`, `games.css`).

## Challenge cards on phones

- In `src/mobile.css` (phone widths only): the number / tick / x box is 32px (was 44-51px), the text's start padding follows it, and the card has a lower minimum height and less padding. Measured in a test page: a one-line card went from 96px to 81px, a card with a 2-line title from 154px to 126px; PC cards unchanged (117px).

## Games screen mascot

- The main games screen ("ابدأ اللعب") has no mascot rules of its own any more: it follows the same header rules as the how-to-play screen, so they match exactly. Measured in a test page (Chromium): 46x46 at 360x740, 48x48 at 390x844 and 50x50 at 1280x900 on both screens. The earlier attempt copied the how-to-play rules that look right in the file but lose to a stronger rule there (the real how-to-play mascot is about 50px, not 100px), which made it too big.
- The category directory heading is unchanged.

## Hearts timer format

- The corner timer now shows hours and minutes only (for example `5:42`, no seconds, no leading zero), rounded up to the next minute. Code: `formatCountdown` in `src/components/PlayerStatusBar.tsx`.

## Phone polish (branch `feat/home-polish`)

- New `src/mobile.css`: phone-only rules (600px wide or less), loaded last. First change: the home screen's main box starts below the corner buttons. Plan: `docs/plans/home-polish-mobile.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Vercel security headers (branch `feat/vercel-headers`)

- New `vercel.json` with safe headers (nosniff, no framing, referrer policy, permissions policy, HSTS). No CSP on purpose (ads); see `docs/plans/vercel-headers.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Suggestions page (branch `feat/suggestions`)

- New page "اقتراحات" replaces the nav "اليوم" button: list with tabs (challenges / categories), category chips, top/newest sort, up/down votes, and a suggest form (accounts only; guests get a "you need an account" dialog but can vote). Migration `202612060002_suggestions.sql` (run by hand in Supabase). Plan: `docs/plans/suggestions.md`. Reviewing by hand: `docs/reviewing-suggestions.md`.
- Categories other players suggested also appear (marked "(مقترحة)") in the challenge form's category list, and suggesting a category that is already waiting is refused (migration `202612060003`, run by hand). A challenge that picks one stores its name as the proposed new category.
- Suggested challenges have a difficulty (easy / medium / hard, default medium) chosen in the form, shown on the card, and used when approving (migration `202612060004`, run by hand).
- The nav button still uses the old "today" icon.
- UI fix: votes sit in one row (arrow, score, arrow) so cards are shorter; the "+ اقترح" button is green and sits above the nav bar (the shared button colors only exist on the home screen, so this page sets its own).
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Accessibility (branch `feat/accessibility`)

- Dialog focus handling, screen-reader text and a reduced-motion rule, with no visual changes. Plan and what was left out: `docs/plans/accessibility.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## CAPTCHA (branch `feat/captcha`)

- Turnstile token on guest sign-in, email sign-in/sign-up and reset requests (`src/lib/captcha.ts`, `AuthContext.tsx`, `AuthDialog.tsx`). Does nothing until `VITE_TURNSTILE_SITE_KEY` is set. Setup steps and order: `docs/plans/captcha.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Guest cleanup and Google fix (branch `feat/guest-cleanup-google-fix`)

- Google sign-in from a guest session now signs in to the existing account; only sign-up links. Daily pg_cron job deletes guests unused for 30 days (migration `202612060001`, run by hand in Supabase). Plan: `docs/plans/guest-cleanup-google-fix.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Error and loading states (branch `feat/error-loading-states`)

- Audit result and fixes are in `docs/plans/error-loading-states.md`: friendly Arabic errors (`src/lib/errors.ts`), offline bar, crash screen, hearts auto-retry, profile stats retry.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Pixel font (branch `feat/pixel-font`)

- The whole app uses Handjet (pixel/dot-matrix, Arabic + Latin) from Google Fonts via `index.html`; one variable `--font-pixel` in `src/index.css`. Plan: `docs/plans/pixel-font.md`.
- Handjet looks smaller than Tahoma at the same size, so some sizes may need a bump after a visual check.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Hearts countdown (branch `feat/hearts-countdown`)

- The home corner is restyled and shows a HH:MM:SS timer to the full refill while a heart is missing. Code: `HeartsContext.tsx` (`refillAt`), `PlayerStatusBar.tsx`, `App.css`. Plan: `docs/plans/hearts-countdown.md`.
- The timer uses the device clock against the server's loss time, so a wrong device clock shifts it; the server refill is unaffected.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Expired link notice (branch `feat/link-expired-notice`)

- Opening an email link that expired or was already used shows a dialog ("الرابط ما عاد يشتغل") over whatever screen is behind it; "حسناً" closes it and cleans the address. Code: `src/lib/supabase.ts` (`openedWithExpiredLink`), `src/features/auth/LinkExpiredNotice.tsx`, `src/App.tsx`. Plan: `docs/plans/link-expired-notice.md`.
- Test: add `#error=access_denied&error_code=otp_expired` to the site address, or open a reset link twice.
- Not run (skipped at the user's request): lint, typecheck, tests and build, so this has not been compiled.

## Free guess limit (branch `feat/guess-free-limit`)

- Migration `202612050001_limit_free_guesses.sql` needs to be run in Supabase: adds `challenge_runs.wasted_guesses` and the same `check_challenge_guess` with an allowance. Empty guesses and repeats of an already-found answer are free 10 times per run, then each counts as a wrong guess. Normal guesses are not limited or slowed. The number 10 is in the function and can be changed in a new migration.
- App: typing an answer that is already on the board shows "هالإجابة لقيتها من قبل." and costs nothing. An exact match with a displayed answer is caught without asking the server; another spelling is reported by the server as a duplicate. The app already ignored empty guesses before asking the server.
- The app changes work before the migration is run (the message just never reaches the server rule). Plan: `docs/plans/guess-free-limit.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Leaving a challenge marks it lost (branch `fix/mark-lost-on-leave`)

- Leaving an unfinished run already counted as a loss on the server, but the card only turned red after the list reloaded (the next time a challenge was started). It now turns red with an X straight away; a won challenge keeps its won mark. Plan: `docs/plans/mark-lost-on-leave.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Category row capped at 4 (branch `feat/category-row-cap`)

- The Games page category row shows at most 4 categories in one row (no wrapping to a second row). The rest are under "عرض جميع الفئات". A selected category that is outside the first 4 is shown first; otherwise the row stays as it is. The daily category is not pinned. Plan: `docs/plans/category-row-cap.md`.
- Order is still `sort_order`; a ranking is planned.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Daily challenge opens directly (branch `fix/daily-opens-directly`)

- Tapping the home "تحدي اليوم" button now shows a short loading message and goes straight into the challenge; the challenge list no longer flashes first. If the challenge cannot start (no hearts, error) the Games page appears with the usual prompt or message. Plan: `docs/plans/daily-opens-directly.md`.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Fix: guesses failed (branch `fix/guess-run-abandoned`)

- Cause: commit `6681353` (2026-12-04) refreshed the hearts right after a run started. `get_player_hearts` on the server also closes every open run, so the new run was ended at once and every guess failed with "This challenge run has ended." That also recorded a false loss for the challenge each time.
- Fix (client only): no hearts read right after a start (hearts are lowered locally and refreshed when the run ends), and the refresh on tab return is paused while a run is open. Plan: `docs/plans/fix-guess-run-abandoned.md`.
- Effect on data: runs started between that commit and this fix were closed immediately, so some test (and real) players have extra losses and `lost` marks on challenges they never really played. Not cleaned up.
- Noticed: reading the hearts should never close a run that is being played; a server-side fix (for example `get_player_hearts` not closing open runs, or closing only old ones) would be safer than relying on the client. Not done.


## Admin dashboard (branch `feat/admin-dashboard`)

- New page `/admin` (lazy loaded, no guest account, noindex): email/password sign-in, then two sections: suggestions (approve, reject, edit with aliases) and challenges + categories (list, edit, publish/hide, delete, add, category CRUD). Plan: `docs/plans/admin-dashboard.md`, setup: `docs/admin-dashboard.md`.
- Migration `supabase/migrations/202612070001_admin_dashboard.sql` (run by hand): `private.admins`, `is_admin()`, `admin_*` functions that all check admin status. Adds `challenges.suggested_by` and `suggestion_answers.items` (answers with aliases).
- `vercel.json`: rewrites for `/admin`, `X-Robots-Tag` and no-store for it.
- Not run (skipped at the user's request): lint, typecheck, tests and build. Nothing here has been compiled yet.

## Admin: daily challenges tab (branch `feat/admin-dailies`)

- New tab "اليومية" in `/admin`: 30-day calendar with empty days marked, add / edit / delete / unschedule per day, past list, and bulk scheduling of existing challenges onto consecutive free days. Plan: `docs/plans/admin-dailies.md`.
- Migration `supabase/migrations/202612070002_admin_dailies.sql` (run by hand): `admin_list_dailies`, `admin_schedule_dailies`, `admin_unschedule_daily`.
- Small fix: editing a daily in the challenges tab now preselects a category so it can be saved. Taken-day errors show a friendly message.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Admin: scrolling and home button (branch `fix/admin-scroll-home`)

- Cause of no scrolling: the game locks `html` and `body` (`overflow: hidden`), so the admin page could not scroll. The admin page now scrolls inside its own full-screen box (`.admin-scroll`). Game screens are untouched.
- Added a "🏠 الرئيسية" button (link to `/`) on the admin header, the sign-in screen and the "not allowed" screen.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Share preview and icon (branch `feat/share-preview`)

- New tab icon (pixel "10" logo), page name "Top10", description, Open Graph / Twitter tags and a 1200x630 share image, web manifest. Plan: `docs/plans/share-preview.md`. TODO item 25 ticked.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Suggestions with aliases (branch `feat/suggest-aliases`)

- The suggest-a-challenge form now has an "accepted alternatives" field under each answer (comma separated), with the same hint as the admin editor. The admin dashboard already shows and edits them, and approving copies them to the challenge.
- Migration `supabase/migrations/202612070003_suggestion_aliases.sql` (run by hand, after 0001): `create_suggestion` takes answers as `[{label, aliases}]` (old text[] version dropped). Until it is run, sending a suggestion with the new site fails.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Profile overhaul (branch `feat/profile-overhaul`)

- Profile page: email removed from the header, refill timer next to the hearts (same hook as home, now in `src/features/hearts/useRefillCountdown.ts`), daily streak (current and best), 14-day roadmap (tick / X / dash), stat tiles regrouped in 2 columns (played, won, lost, win rate, fastest win, days played), progress per category. The page now scrolls. Plan: `docs/plans/profile-overhaul.md`.
- Migration `supabase/migrations/202612070004_profile_overview.sql` (run by hand): `get_profile_overview`. Until it is run the page shows the old stats plus a "could not load streak and progress" message.
- A day counts as won if any run was won that day (replaying a won challenge counts too). Days are Damascus days.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Profile: top categories and search (branch `feat/profile-categories-top5`)

- Progress per category now shows only the top 5 by number of solved challenges (categories with none solved are hidden); a button shows all, with a search box. The paragraph under the streak was removed. Client only, no new SQL.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Profile: last 3 games (branch `feat/profile-recent-games`)

- The profile shows the last 3 finished games (title, category, when, and how many of the 10 answers were found, green for a win and red for a loss). Migration `supabase/migrations/202612070005_recent_games.sql` (`get_recent_games`, run by hand). Until it is run the section is simply hidden.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Turnstile check in the page, hearts read keeps active runs (branch `fix/hearts-run-close`)

- Turnstile: the check now shows above the sign-in / sign-up / guest / reset button (and the admin sign-in), starts as soon as it appears, and the button says "جارٍ التحقق…" until it is ready. Tokens are used once and a new check starts after each request. Guest upgrade by email has no check (Supabase does not check it). New `src/lib/useCaptcha.ts`; the old bottom-of-screen box remains only for requests without a slot (`getCaptchaToken`, used by the automatic guest sign-in).
- Server: migration `supabase/migrations/202612070006_hearts_read_keeps_active_runs.sql` (run by hand): `get_player_hearts` no longer closes a run being played; it closes only runs open over an hour. Starting a new challenge still closes older open runs at once.
- Data: `docs/cleanup-false-losses.sql` (preview + one-time cleanup of the false losses from Dec 4-5, run by hand).
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Admin: players tab (branch `feat/admin-players`)

- New tab "اللاعبون" in `/admin`: list with search and filters, rename, reset hearts, ban/unban, delete. Migration `supabase/migrations/202612070007_admin_players.sql` (run by hand).
- A banned player is signed out at once; an access token already issued can work for up to an hour. Deleting a player deletes their progress and suggestions.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## To-do additions

- Added items 28 (ads filter), 29 (1 heart every 2 hours) and 30 (infinite hearts from the admin dashboard) to `docs/TODO.md`.

## Hearts: 1 every 2 hours (branch `feat/hearts-two-hour-refill`)

- Server: migration `202612070008_two_hour_heart_refill.sql` (run by hand). Client: the timer counts to the next heart and shows H:MM:SS again. Plan: `docs/plans/two-hour-hearts.md`. Item 30 (infinite hearts) moved to "Later" at the end of the to-do list.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Avatars (branch `feat/avatars`)

- 24 DiceBear pixel-art avatars (CC0): 16 free, 8 unlocked by best streak (3, 7, 14, 30 days) or challenges won (10, 25, 50, 100). Default `a01`. Tap the picture on the profile to choose; it shows on the profile and the home card. Server checks the unlock. Plan: `docs/plans/avatars.md`; migration `supabase/migrations/202612070009_avatars.sql` (run by hand).
- New dependencies `@dicebear/core` and `@dicebear/collection` (^9) added to `package.json` only (no network here, so `package-lock.json` is not updated; Vercel installs them on build).
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Avatars: square pictures, picker error state (branch `fix/avatar-square-loading`)

- Avatars on the home card and profile are squares again (no rounding). The picker shows "تعذّر تحميل الصور" with a retry button instead of loading forever when the library cannot be loaded (most likely cause: migration `202612070009_avatars.sql` not run yet).
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Profile: win streak above the daily streak (branch `feat/win-streak`)

- New "سلسلة الفوز" block (challenges won in a row, current and best; a loss or a game left midway resets it; replays of an already-won challenge are ignored) above the day streak, which is now titled "السلسلة اليومية" (days in a row with at least one win in ANY challenge, not only the daily one; this was already how it worked). Migration `supabase/migrations/202612070010_win_streaks.sql` (`get_win_streaks`, run by hand); until it is run the win-streak block is simply hidden.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Profile: titles and "i" explanation bubbles (branch `feat/profile-info-tips`)

- The 14-day roadmap now has the title "سجلّ آخر ١٤ يوم"; the stats tiles got the title "إحصائياتك". Every profile section title (win streak, daily streak, last 14 days, last games, stats, progress per category) has a small "i" button that opens a short explanation bubble above it (closes on tapping elsewhere or Escape; stays inside the screen). New `src/features/profile/InfoTip.tsx`. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests and build.

## Challenge playing screen polish (branch `feat/playing-screen-polish`)

- PC (width over 600px): the bottom navigation is hidden while playing, and the answer slots are a little smaller.
- Phone and PC: wrong guesses of the current run show as red chips under the guess box (new `ChallengeWrongGuesses.tsx`); they reset on a new attempt.
- Not run (skipped at the user's request): lint, typecheck, tests, build. No SQL.

## Leaderboard (branch `feat/leaderboard`)

- New leaderboard page (weekly and all-time), enabled in the bottom navigation. Server function `get_leaderboard` in migration `202612070011_leaderboard.sql` (run by hand). See `docs/plans/leaderboard.md`.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Roadmap: daily challenges only (migration `202612070012_roadmap_daily_only.sql`)

- The 14-day roadmap on the profile now counts only the daily challenge (✓ won it, ✕ lost it, dash did not play it). Streaks, fastest win and category progress are unchanged.
- The profile text (title and explanation) is updated in the text rewrite that follows. Run the migration by hand in the Supabase SQL editor.

## Text rewrite (branch `feat/text-rewrite-3`)

- Profile, how to play, game/ad/hearts modals, sign-in and error messages rewritten in simple standard Arabic (no dialect). Home, nav bar, leaderboard and suggestions were left as they were, as the owner asked.
- Profile: the daily roadmap has the title "التحدي اليومي · آخر ١٤ يوماً", its legend (tick / cross / dash meaning) is gone, the stats headline has no info box, the last-games and category boxes are shorter.
- How to play: 6 steps (was 3); the list scrolls inside its box when it does not fit.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Standard Arabic everywhere (branch `feat/text-standard-arabic`)

- The home notice, the leaderboard, suggestions (page, form and server error messages) and a few labels were converted from dialect to simple standard Arabic; "مرة ثانية" became "مرة أخرى" across the app. Nothing else changed.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Username change and how-to-play scroll (branch `feat/username-change`)

- Players with an account can change their name every 14 days from the profile (see `docs/plans/username-change.md`). Needs migration `202612070013_username_change.sql`, run by hand.
- The how-to-play page scrolls as a whole now.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Leaderboard shows admin accounts (branch `fix/leaderboard-show-admins`)

- The first version hid admin accounts, so the owner (who plays on an admin account) could not see themselves. Migration `202612070014_leaderboard_show_admins.sql` removes that rule. To hide an admin again later, add the `private.admins` check back.

## Public profiles (branch `feat/public-profiles`)

- Tap a player on the leaderboard to open their profile at `/user/<number>` (a public number, not the account id). See `docs/plans/public-profiles.md`. Needs migration `202612070015_public_profiles.sql`, run by hand (it also puts the admin filter back on the leaderboard).
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Full public profile (branch `feat/public-profile-full`)

- A public profile now shows everything the own profile shows (streaks, daily roadmap, last games, stats, category progress), without hearts or the account section. The own profile and the public one share `ProfileSections.tsx`, with wording for "you" and for a third person.
- Needs migration `202612070016_public_profile_full.sql`, run by hand (replaces `get_public_profile` from `0015`).
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Public profile: fixed navigation (branch `fix/public-profile-nav`)

- The bottom navigation on a public profile was inside the scrolling page and scrolled away. It now sits outside the scroll area (a fixed box around the page). Not run (skipped at the user's request): lint, typecheck, tests, build.

## How to play: fixed navigation, bugs section (branch `fix/how-to-play-nav`)

- The bottom navigation on how to play now sits outside the scrolling area (same fix as the public profile).
- `docs/TODO.md` has a new "Bugs" section (B1 admin dashboard reloads when switching tabs, B2 Cloudflare check slow and misplaced).
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Tab switch no longer loses what you typed (branch `fix/tab-refresh`)

- Cause: coming back to the browser tab makes Supabase hand over a refreshed session object. The admin page treated that as a new sign-in, showed "loading" and threw away the open editor. It now only resets when the person actually changes or signs out.
- The game's `AuthContext` keeps the same user object when only the token was refreshed, so no screen reloads for nothing.
- The suggestion form also saves its draft in this browser (cleared once the suggestion is sent), so even if the phone drops the tab from memory, the text is still there.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Robot check placement and speed (branch `fix/captcha-placement`)

- The Cloudflare script is preloaded (`index.html`) and started at app start (`main.tsx`), so the check shows up sooner.
- Welcome dialog: the check is now at the bottom, under both buttons. The check is shown at 80% size everywhere (sign-in, sign-up, forgot password, admin).
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Robot check: no custom error (branch `fix/captcha-no-custom-error`)

- Removed our own "تعذّر التحقق / إعادة المحاولة" message. The buttons just wait while the check is not ready; Cloudflare's own widget shows its messages and retry. If the Cloudflare script itself cannot load, the app quietly tries again every 3 seconds.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Robot check: "taking long" notice (branch `feat/captcha-stalled-notice`)

- Fallback for when the check never finishes (for example Cloudflare blocked or a very bad connection). It appears only if the check is still waiting after 20 seconds, or the Cloudflare script failed to load 3 times in a row; it goes away as soon as the check succeeds. It offers "حاول مجدداً", which restarts the check without reloading the page. Same in the admin sign-in.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Hint button, first version (branch `feat/hint-button`)

- A "تلميح" button on the playing screen reveals one random answer that was not found yet. The server picks it (`reveal_hint`, migration `202612070017_hints.sql`, run by hand), so answers are never sent early. A revealed answer counts as found, so the last hints can win the run. Unlimited and free for now; `hints_used` is counted per run, ready for the ad requirement and the cap of about 3.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## PC playing screen layout (branch `feat/pc-play-layout`)

- PC (width over 600px): the bottom navigation is back; the answer slots, header and attempts box are a bit shorter so the guess box and the wrong guesses show fully; the hint button now sits inside the attempts box, at the far end, with the "المحاولات" label right before the strike markers. On a phone the hint button stays beside the wrong guesses. New `ChallengeHintButton.tsx`.
- Not run (skipped at the user's request): lint, typecheck, tests, build. No SQL.

## Hint button in the attempts box on phones too (branch `fix/hint-in-attempts-everywhere`)

- The hint button now sits in the attempts box on every screen size (before it was PC only); the wrong guesses are directly under the guess box again. Only the sizing changes stay PC only. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Hint ads (branch `feat/hint-ads`)

- Each run has 1 free hint; every further hint needs one finished rewarded ad, hard cap 3 per run. Both rules are on the server: new migration `202612070018_hint_ads.sql` adds `challenge_runs.hint_credits`, the function `claim_ad_hint(session, run)` (accepts an ad session once) and a new `reveal_hint` that refuses when no hint is left. It reuses the existing ad sessions, so the edge function does not need redeploying.
- The hint button shows a `1/1` badge while a hint is ready, a green "إعلان" badge when an ad is needed (it opens the ad window, and the hint is revealed right after the ad), and is disabled with "انتهت التلميحات" at 3.
- Check: run the migration, open a challenge, press hint (free), press again (ad window opens), finish the ad (a hint is revealed), repeat once, then the button is disabled.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Ad window wording works for any reward (branch `fix/ad-modal-generic`)

- The ad window no longer mentions hearts: leaving says "you will not get the reward" and the button is "اخرج دون مكافأة", so it fits hearts and hints alike. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## To-do list update (branch `docs/todo-more-items`)

- Added items 38 to 41 (scroll bars everywhere, suggestion box category selection, suggested category not showing up through a challenge, change the font) and turned all the suggestions into items 42 to 48. Docs only, no code, no SQL.

## Slim dark scroll bars (branch `fix/slim-dark-scrollbars`)

- One global rule in `src/index.css`: thin scroll bars with a purple thumb (`#4c2d94`) on a transparent track, on every page, dialog, list and the admin. Uses the standard `scrollbar-width` / `scrollbar-color` (Firefox, Chrome 121+, Edge, Safari 18.2+) and falls back to `::-webkit-scrollbar` rules (8px, rounded, lighter on hover) for older Chrome/Safari. The green override in `games.css` was removed so all pages match. On phones, scroll bars are overlay and mostly hidden by the system; the style applies where the browser shows them. No SQL.
- Item 38 ticked. Not run (skipped at the user's request): lint, typecheck, tests, build.

## Category suggested through a challenge is its own suggestion (branch `fix/category-suggestions`)

- When a player suggests a challenge with a NEW category, that category now also appears in the "categories" tab as its own suggestion, so players vote on it independently of the challenge. Done on the server with a trigger (migration `202612070019_category_from_challenge.sql`); it also adds the missing category suggestions for challenges already waiting, and closes a waiting category suggestion as approved when a category with that name is created (by approving it, or by approving a challenge that brought it). The extra row has no `author_id`, so it does not count toward the author's 5-per-day limit; the author's name still shows. No app code changed.
- Known small side effect: because the row has no author id, the author can also vote on it.
- Item 40 done. Items 39 (category selection in the form) still needs details. Not run (skipped at the user's request): lint, typecheck, tests, build.

## Category picker is a drop-down (branch `fix/category-picker-dropdown`)

- In the suggest-a-challenge form the category list is no longer always shown. It is one field: tap it and the list opens (search by typing); choosing a category closes it and the field shows the choice ("+ فئة جديدة" for a new one, then the name field appears below). Closes on choosing, on leaving the field, or Escape. Only `SuggestForm.tsx` changed; no SQL.
- Item 39 done. Not run (skipped at the user's request): lint, typecheck, tests, build.

## New font: Cairo (branch `feat/new-font`)

- The whole app (and the admin headings) now uses Cairo, a clean and very readable Arabic and Latin font with bold weights, instead of the pixel font Handjet. It is loaded from Google Fonts in `index.html`; the CSS variable `--font-pixel` kept its name and now points to Cairo, so no other rule changed. The pixel art (icons, borders, mascot) is untouched. The legal pages (`/privacy.html`, `/terms.html`) have their own style and were not changed. No SQL.
- Cairo letters are a bit bigger and taller than Handjet, so check tight spots on a phone (answer slots, buttons, the hint button, the nav bar, the leaderboard rows) and tell me what to adjust. To try another font, change the family in `index.html` and the variable in `src/index.css`.
- Item 41 done. Not run (skipped at the user's request): lint, typecheck, tests, build.

## Green "check your email" notice, no custom Turnstile notice (branch `fix/auth-notice-color`)

- "Account created, check your email" and "we sent a confirmation link" now show in green (`.auth-error--success`) instead of red; real errors stay red.
- The "verification is taking longer than usual, try again" notice was removed everywhere (sign-in dialog, admin login, `useCaptcha`, CSS). Only Cloudflare's own messages remain; the script still quietly retries loading in the background. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Suggestions: category filter without sideways scroll (branch `feat/suggestion-category-filter`)

- The category filter row no longer scrolls sideways. It shows "الكل", the chosen category (if any) and a new "كل الفئات" button that opens a window listing every category (new `CategoryFilterDialog.tsx`); picking one filters the list and closes the window. Chips wrap instead of scrolling. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## "All" category and pinned daily category (branch `feat/all-category`)

- Games menu order is now: the daily category (pinned first), "الكل" (new), then the other categories in the database order. "الكل" shows every published challenge ordered by release date (the `created_at` column), newest first, and is the category selected when the page opens. The past daily challenges are not mixed into "الكل" (they stay in the daily category). "الكل" is a list-only category made in the app, nothing in the database. The `arrangeCategories` function in `GamesPage.tsx` is the one place to change the order later (trending / new stats); `fetchPublishedChallenges` in `catalog.ts` is where per-challenge ordering would go. No SQL.
- Note: challenges added at the same moment share the same release time, so their order among themselves is by title.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Suggestions filter: 3 categories and a search in the list window (branch `feat/suggest-filter-search`)

- The filter row now shows "الكل", the first 3 categories (a chosen category outside them takes the first place) and the "كل الفئات" button. The list window has a search box and, on PC only (width over 600px), is wider with two columns; phones keep the normal dialog. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## "All" before daily in the games menu (branch `fix/all-before-daily`)

- The order is now "الكل", then the daily category, then the others (one line in `arrangeCategories`, `GamesPage.tsx`). No SQL.

## Green "new" tag on recent challenges (branch `feat/new-tag`)

- A green "جديد" tag shows under the number badge on challenges added in the last 3 days (`NEW_CHALLENGE_DAYS` in `catalog.ts`, counted from `created_at`, which for approved suggestions is the approval time). Daily challenges never get it. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Daily card date no longer touches the number badge (branch `fix/daily-date-position`)

- Daily challenge cards get the class `challenge-card--daily` and a minimum height that fits top padding + badge + gap + the date line, so the date sits below the badge instead of running into it (separate value on phones in `mobile.css`). No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Chosen category takes the last slot (branch `fix/selected-category-last`)

- In the games menu, a category picked from the full list (not one of the first four) now appears in the last slot of the row instead of the first, so the pinned all / daily cards stay in place. One line in `CategorySelector.tsx`. No SQL.

## Cairo fitted to the old layouts (branch `fix/font-fit`)

- Cairo is bigger and has a much taller line box than the old pixel font (the sizes in the CSS did not change). Two global knobs in `:root` of `src/index.css` bring it back: `font-size-adjust: 0.4` (smaller number = smaller letters) and `line-height: 1.3`. Not seen on a screen (nothing can be run here), so the numbers are a first guess to tune. No SQL.

## Games menu uses the same all-categories window (branch `feat/shared-category-modal`)

- "عرض جميع الفئات" on the games page now opens the same searchable window as the suggestions page (`CategoryFilterDialog`, shared; it has a `showAllOption` switch, off here because the list already has its own "الكل" category). The old full page `AllCategoriesPage.tsx` was removed (its `.category-directory` CSS is now unused). Bigger two-column window on PC only. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Headline sizes in the games menu (branch `fix/headline-sizes`)

- Challenge card titles and category card names: a bit bigger on PC (over 600px wide, `games.css`) and a bit smaller on phones (`mobile.css`: 15px and 14px). No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## New tag restyled (branch `fix/new-tag-style`)

- The "جديد" tag is now see-through green (16% fill) with a dashed green edge, exactly as wide as the number badge so it no longer sticks out of the card; on phones it follows the smaller 32px badge (`mobile.css`). No SQL.

## New tag smaller and higher (branch `fix/new-tag-smaller`)

- The "جديد" tag is smaller (narrower than the badge, 9 to 11px text, 1px dashed edge) and sits closer under the number badge (2px gap on PC, about 2px on phones), centered under it. No SQL.

## Nav order and a working home leaderboard (branch `feat/nav-order-home-leaderboard`)

- Bottom navigation: "المتصدرون" and "اقتراحات" swapped places (leaderboard now sits next to home).
- The leaderboard box on the home screen now works: it shows this week's top 3 (rank, avatar, name, score) side by side. Tapping a player opens their public profile (`/user/<number>`); tapping the title opens the full leaderboard page. It loads only for signed-in players (guests included) and shows a short note while loading, on errors, or when nobody has solved a challenge yet. New `HomeLeaderboard.tsx` and `home-leaderboard.css`; `HomePage` got an `onOpenPlayer` prop from `App.tsx`. Uses the existing `get_leaderboard`, so no SQL.
- The box is taller than the old empty one, so check the home screen fits on small phones and short PC windows. Not run (skipped at the user's request): lint, typecheck, tests, build.

## Suggest button no longer behind the nav bar on phones (branch `fix/suggest-button-nav`)

- On phones the suggestions page reserves 28px more under its content (`mobile.css`), because the navigation bar got taller with the new font and Android's moving address bar changes the visible height. The "suggest" button now sits above the bar. No SQL.
- Not seen on a device. If it is still low, tell me the phone and I will raise the number (the `+ 28px`).

## Home leaderboard slimmed (branch `fix/home-lb-slim`)

- The home leaderboard box lost its extra text: the title is just "المتصدرون", the rank numbers are gone, the notes are one or two words, and the top three sit in one short row (small avatar, name, score). No SQL.

## Last 14 days roadmap counts a daily only on its own day (branch `fix/daily-streak-old-dailies`)

- Bug: playing an older daily marked the day you played it (so today's cell filled in). Now a cell counts only the daily challenge OF that day, played on that day (Damascus time, by the run's start time). Older dailies played later change nothing in the roadmap. Migration `202612070020_daily_roadmap_own_day.sql` replaces `get_profile_overview` (own profile) and `private.profile_overview_for` (public profiles). The "daily streak" numbers (days in a row with a win, any challenge) are unchanged. No app code changed.
- Past cells that were filled by playing an older daily later will turn empty after the migration (they were not on their own day).

## Daily calendar: 7 days back, today, 6 ahead, a full calendar window, titles on hover (branch `feat/daily-calendar`)

- The profile roadmap (own and public) now shows 14 cells: the last 7 days, today (yellow dashed frame) and the next 6 days (dotted, dim). Each cell is a button: hovering shows `date · title of that day's daily challenge` (a native tooltip), tapping selects it and shows the same line under the grid (for phones). Future days never reveal a title.
- "عرض التقويم الكامل" opens a month calendar window (`DailyCalendarDialog.tsx`, week starts on Saturday) with previous/next month buttons, back to the month of the player's first game, same cells and tap/hover titles. Works for the own profile and for public profiles.
- New shared piece `DayCell.tsx`; `overview.ts` got `buildDays` and a `future` status; `api.ts` got `fetchDailyCalendar`.
- SQL: migration `202612070021_daily_calendar.sql` adds `private.daily_days_for`, a new `get_daily_calendar(p_from, p_to, p_public_id)` (range up to 62 days; a public id is checked like public profiles: no guests, banned or admins), and replaces `get_profile_overview` and `private.profile_overview_for` (7 back / 6 ahead, titles included, and the "played on its own day" rule from `0020`, which it supersedes).
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## To-do update (branch `docs/todo-calendar-support`)

- Added item 49 (calendar goes back to the first daily at launch) and wrote the plan for item 42 (report a problem and contact support in settings). Docs only.

## Report a problem + support (branch `feat/reports`)

- Settings now has "الإبلاغ عن مشكلة" (opens `ReportDialog`: type, headline, explanation, optional screenshot up to 3 MB, and an optional email for guests; a signed-in account's own email is used automatically on the server) and "تواصل مع الدعم" (a mailto link, shown only when the environment variable `VITE_SUPPORT_EMAIL` is set; add it in Vercel and redeploy).
- Migration `202612070022_reports.sql`: table `reports` (RLS, no direct access), `create_report` (5 per day per player, guests allowed, screenshot must be in the player's own folder), admin functions `admin_list_reports` and `admin_set_report_status`, and a private storage bucket `report-screenshots` (images up to 3 MB; players upload into their own folder; only admins can read).
- Admin dashboard: new "البلاغات" tab (new / done) showing type, sender, time, message, email, page, browser and a button to open the screenshot (a 10-minute link), plus "mark done".
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Font: Lalezar (branch `feat/font-lalezar`)

- The app font is now Lalezar (Google Fonts) instead of Cairo: the link in `index.html` and the `--font-pixel` variable in `src/index.css`. Nothing else changed, so the two size knobs (`font-size-adjust`, `line-height`) still apply and may need re-tuning for this font. Lalezar has one heavy weight only, so every weight in the CSS looks the same (no fake bold, `font-synthesis: none`). No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Back to Cairo (branch `revert/font-cairo`)

- The Lalezar experiment was undone: the app font is Cairo again (`index.html` link and `--font-pixel` in `src/index.css`). No SQL.

## Suggestion form: no aliases field (branch `feat/suggest-no-aliases`)

- The suggest-a-challenge form no longer asks players for accepted alternatives; answers are just one field each. Suggestions are sent with empty aliases (the server already accepts that), and the admin adds aliases when approving (soon with the AI "suggest aliases" button). Old saved drafts with aliases are ignored. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## AI alias suggestions (branch `feat/ai-aliases`)

- New edge function `suggest-aliases` (admin-only, key in the `GROQ_API_KEY` secret, optional `GROQ_MODEL`). The challenge editor in the admin has "اقترح بدائل" per answer and "اقترح بدائل للكل"; results merge into the aliases field and stay editable. Plan: `docs/plans/ai-aliases.md`. No SQL.
- Needs deploying and the secret set by hand (steps in the chat). Not run (skipped at the user's request): lint, typecheck, tests, build.

## AI alias errors in a window (branch `feat/ai-error-detail`)

- When the AI request fails, the admin editor shows a short red line ("... — اضغط لعرض التفاصيل"); tapping it opens a window with the full technical text (HTTP status, model, the AI's own error body) and a copy button. The edge function `suggest-aliases` now returns a `detail` field on every failure, so it must be redeployed. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## AI model picked automatically (branch `feat/ai-auto-model`)

- `suggest-aliases` no longer relies on one fixed model name (the old default did not exist for the user's key). It asks Groq for the models the key can use and takes the first one from a preference list (gpt-oss-120b, llama-3.3-70b, qwen3-32b, gpt-oss-20b, llama-3.1-8b), skipping speech/safety models; cached for an hour. The `GROQ_MODEL` secret still overrides it. Also: reply JSON is extracted even if the model adds text, and max tokens raised to 2000 for thinking models. Function must be redeployed. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## TODO cleanup (branch `docs/todo-drop-anticheat`)

- Removed item 45 (anti-cheat and guess rate limits) by the owner's decision, recorded in the Notes so it is not proposed again. Moved item 44 (backups) to a new section at the bottom for right before or after launch. Docs only.

## Logout button removed from the profile (branch `feat/profile-no-logout`)

- The profile page no longer has a log-out button (it stays in settings); the account section there now shows only for guests (the sign-in prompt). Item 51 (smarter answer matching) removed from the TODO by the owner's decision. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Account deletion (branch `feat/account-deletion`)

- Settings has "حذف الحساب" for signed-in accounts: password check on the server, then a 7 day grace period with a cancel button in settings, then a daily job deletes the account and all its data. Plan and known limits: `docs/plans/account-deletion.md`. Needs migration `202612160001_account_deletion.sql` run by hand.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Ad provider site verification (branch `feat/ad-site-verification`)

- Added a second `6a97888e-site-verification` meta tag (new content value) to `index.html`, next to the existing one, for the new ad provider. Remove whichever tag is no longer needed once verification is done.

## Domain playtopten.me (branch `feat/domain-robots-sitemap`)

- Added `public/robots.txt` (blocks /admin from search engines, points to the sitemap) and `public/sitemap.xml` for https://playtopten.me. Sign-in redirects already use `window.location.origin`, so no code change was needed there; share previews use `VITE_SITE_URL` (set it to https://playtopten.me in Vercel). Dashboard steps (Vercel, Supabase URL configuration, Turnstile, email) were given in the chat.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Offline bar no longer gets stuck (branch `fix/offline-banner-real-check`)

- The "no internet" bar trusted `navigator.onLine`, which can stay false after a VPN is switched off even though the connection works (the bar then survived page refreshes). Now, when the browser says offline, the bar makes a tiny real request to the site (`/favicon.svg`, HEAD) and only shows if it fails; it re-checks every 5 s while really offline, every 15 s while the browser flag is stuck, and on focus / online / offline events. Frontend only, no SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Fix: false "offline" (branch `fix/offline-false-positive`)

- After switching a VPN the browser's online flag (navigator.onLine) can stay on "offline". The app trusted it in two places: `isNetworkError` (every error became "no connection") and the top bar. Now `isNetworkError` looks only at the error text, and `OfflineBanner` shows the bar only after two real failed requests to the site (10 s timeout each, GET not HEAD); the browser's events only trigger a check. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## TODO update after the domain and email setup (branch `docs/todo-domain-smtp`)

- Ticked item 3 (Resend SMTP on playtopten.me works), clarified item 28 (the ad filter), updated the Notes, and added a "Launch setup on playtopten.me" section (L1 to L8). Docs only.

## TODO ticks (branch `docs/todo-tick-launch-setup`)

- Ticked L1, L2 and L3 (domain in use, Supabase URL configuration done, Turnstile working) and added H1 about Vercel Hobby being non-commercial, to decide before real ads. Docs only.

## Home leaderboard: no extra text (branch `fix/home-leaderboard-text`)

- The home leaderboard now shows only the title "المتصدرون" when there are no players yet, while loading, or when loading fails; the "كن الأول!" / loading / error lines were removed. Players still show when there are any. No SQL.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Legal pages update and support address (branch `docs/legal-pages-update`)

- Privacy policy and terms (dated December 19, 2026): contact is now support@playtopten.me (the personal Gmail address is gone from the public pages); added the public profile and leaderboard, suggestions and votes, problem reports with screenshots, the Turnstile CAPTCHA, Resend email delivery, Google Fonts, and self-service account deletion with the 7 day wait.
- Settings also shows the support address as plain text under the support links, so it can be copied when no mail app opens from the mailto link.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Ad provider site verification, third tag (branch `feat/ad-site-verification-2`)

- Added a third `6a97888e-site-verification` meta tag (content `d56951fa...`) to `index.html`, for the domain playtopten.me. Remove the old tags once verification is done.

## One game name: Top Ten (branch `fix/unify-game-name`)

- The name is now "Top Ten" in Latin text (page title, share tags, web manifest, admin tab title, legal pages) and "توب تن" in the Arabic game screens, so Google's brand verification sees the same name on the homepage and on the consent screen. The share image is only the "10" logo, so it needed no change. The Google consent screen app name must also be set to "Top Ten" in Google Cloud.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Verification tag first in the head (branch `fix/verification-tag-first`)

- Moved the newest `6a97888e-site-verification` meta tag (`d56951fa...`) to the very top of the head, right after the charset tag, so a checker that reads only the first tag with that name finds it. The two older tags with the same name are still below it; remove them if the provider still cannot verify.

## TODO: Google sign-in done, branding parked (branch `docs/todo-google-parked`)

- Ticked L5 (Google sign-in works) and noted the brand verification as parked. Docs only.

## Ad test page (branch `feat/ad-test-page`)

- New private page `/ad-test` (not linked, noindex, blocked in robots.txt and with an X-Robots-Tag header, no sign-in needed) that loads the ExoClick outstream tag (zone 6142426, script `https://a.magsrv.com/ad-provider.js`) and has an "إعلان جديد" button that requests a new ad in a fresh element. It shows a status line (script blocked, waiting, ad shown, or no ad after 6 seconds) and a request counter. `vercel.json` got the rewrite and header for it. The game's own ad flow is untouched. Delete the page when the ad testing is over.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Ad test page now plays a VAST tag (branch `feat/ad-test-vast`)

- The outstream tag showed no ads, so `/ad-test` now requests the VAST tag `https://s.magsrv.com/v1/vast.php?idz=6142432` and plays it with the same Google IMA player as the game's ad window (nothing from the game's own ad flow is changed and no reward is given). The button "إعلان جديد" starts a fresh request; the page shows the phase (requesting, playing, completed, skipped, failed), and a log with the ad's title, advertiser, duration, skippable state and any IMA or VAST error code. Still unlinked and noindex. Delete it when the ad testing is over.
- Not run (skipped at the user's request): lint, typecheck, tests, build.

## Ad test page: two networks (branch `feat/ad-test-two-networks`)

- `/ad-test` now has two separate test players: ExoClick (VAST zone 6142432) and HilltopAds (the tag the game uses today, from `adConfig.ts`). The player code moved to `src/features/adtest/AdTester.tsx` and takes a title and a VAST tag, so another network is one more line. Each block has its own button, status, counter and log. The game's own ad flow is untouched. Not run (skipped at the user's request): lint, typecheck, tests, build.

## 2026-12-20 — ads.txt for Playgama
- Added `public/ads.txt` with the Playgama Ad line so the site can be verified at https://playtopten.me/ads.txt.

## 2026-12-20 — Playgama Ad block on /ad-test
- `PlaygamaTester.tsx`: loads Playgama SDK v0.3 (`playgama.com/ads/v0.3.js?clid=…`), `init()`, `requestOutOfPageAd('rewarded')`, handles ready/rewarded/closed/empty, logs every event. Test page only; the game's ad flow is unchanged.

## 2026-12-20 — Automatic guest sign-in
- Visitors with no session are signed in as a guest automatically (`AuthContext`, with the Turnstile check); the "welcome" choice dialog is gone, and `AuthDialog` is now only the login / sign-up / forgot-password form, opened by the player.
- If the automatic sign-in fails (no connection, failed check) `App.tsx` shows a message with a retry button.
- Guests get a green "تسجيل الدخول" button under the player card on the home screen (also still on the profile page and in settings).
- Why: the site opens straight to the game, as Google's brand verification expects, and new players are not stopped by a choice.

## 2026-12-21 — Category deletion with old suggestions
- Migration `202612210001_delete_category_clears_old_suggestions.sql`: `admin_delete_category` now deletes approved/rejected suggestions of the category along with it; only pending suggestions still block it (with a clear message).

## 2026-12-21 — About popup and English name (Google branding verification)
- Home screen title is now "Top Ten" (English), matching the Google consent screen name.
- `features/about/`: `AboutContent` (name, what the game is, why sign-in exists, privacy/terms links; Arabic + one English paragraph), `AboutDialog` (popup, shown once per browser on the home screen, flag in localStorage), settings entry «عن اللعبة».
- The same text is in the retry screen (guest sign-in failed) and as plain HTML inside `#root` in `index.html`, so crawlers and reviewers see it.
- To do by the user: set the consent screen name to exactly "Top Ten", verify the domain in Search Console, wait 24 hours, then "I have fixed the issues".

## 2026-12-21 — Clean legal URLs
- `vercel.json` `cleanUrls: true`: the legal pages are now `/privacy` and `/terms` (the old `.html` addresses redirect to them). All links, the sitemap and the raw HTML in `index.html` use the new addresses.
- To do by the user: change the privacy policy / terms links on the Google consent screen (Branding tab) to https://playtopten.me/privacy and https://playtopten.me/terms.

## 2026-12-21 — About text on the loading screen, shorter wording
- The loading screen (shown while the session and the automatic guest sign-in are set up) now shows `AboutContent` plus «لحظة من فضلك…», so a checker that runs the page's scripts still sees the name, the description and the legal links instead of an empty "please wait".
- The description is shorter (also in the raw HTML in `index.html`).

## 2026-12-21 — Guest sign-in could hang on the loading screen
- The automatic guest sign-in used a hidden Turnstile check with no time limit, so if it never answered the loading screen stayed forever (seen after logging out and in a private window).
- `getCaptchaToken` now gives up after 12 s (hidden) / 90 s (visible); `AuthContext.createGuest` retries once with the check shown on screen, puts a 20 s limit on the sign-in request, and records which step failed. The retry screen shows that detail in small text so it can be reported.
- About text shortened again (guest/Google wording removed); privacy and terms moved to a small footer at the very bottom (popup, loading screen, retry screen, raw HTML).

## 2026-12-21 — Animated wait, no first-visit popup
- The loading screen's "لحظة من فضلك" has three animated dots.
- The hidden robot check now waits 4 s (was 12 s) before the visible check is shown.
- The first-visit about popup is removed (the loading screen carries the description); the settings entry «عن اللعبة» stays (button now says «إغلاق»). `aboutSeen.ts` deleted.

## 2026-12-21 — Fix 404 on /ad-test, /admin, /user
- `cleanUrls: true` broke the rewrites to `/index.html` (404 on `/ad-test` and likely `/admin`, `/user/<n>`). Removed it; `/privacy` and `/terms` are now explicit rewrites to the `.html` files, so the `.html` addresses still work too.

## 2026-12-21 — Playgama is the game's ad network
- `features/ads/playgama.ts`: shared loader for the Playgama SDK (v0.3, client id in the file); the `/ad-test` block uses it too.
- `RewardedAdModal` (hearts refill and hint ads) now asks Playgama for a rewarded ad: server session is started first (`beginAdReward`), the SDK draws the ad over the page, the reward is claimed (`onReward` → `rewarded-ad` function) only when Playgama sends `rewarded`; `closed` before that = no reward; `empty` / 15 s timeout = "no ad now".
- Removed from the modal: the IMA video player, the "leave without reward?" confirm and the unload warning (Playgama's own overlay has its close button). The back button now closes the ad screen.
- Server side unchanged (5 s minimum between start and claim, 15 min expiry).
- Left in place: IMA/VAST files, used only by `/ad-test`; delete with that page.

## 2026-12-21 — Legal pages for Playgama
- `privacy.html` / `terms.html` (updated December 21, 2026): name Playgama and its partners as the ad provider (IMA/Google ad player mention removed), ads are optional, what the ad provider may collect, ad choices and opt-out links, legal bases, fuller rights (EU/UK/US), no interest-based ads to children, ad-fraud rule and "reward only if finished" in the terms.
- Open: Playgama's terms (5.4, 10.3) also ask for consent mechanisms (CMP/TCF) "when applicable", e.g. EU/UK visitors; the game has no consent banner yet.

## 2026-12-21 — Ad retries and clearer messages
- `RewardedAdModal`: no fill, a failed request or a 15 s timeout is retried quietly (`AD_MAX_ATTEMPTS` = 3 tries, 1.2 s apart, in `adConfig.ts`); the same server reward session is reused for all tries.
- After the last try: "لا يوجد إعلان متاح الآن" with a «حاول مرة أخرى» button. Separate messages for: script blocked (ad blocker), server would not start a session, ad closed early (button «شاهد إعلانًا»), ad watched but reward call failed (button re-claims the reward without showing another ad).
- A `closed` event waits 1.5 s so a late `rewarded` event still counts.

## 2026-12-21 — Ad screen polish
- The ad screen's wait text has the same moving three dots as the loading screen.
- The retry button had no colour (it used `--green`, which is not defined there); it now has its own green pixel style.

## 2026-12-21 — Audit fix: never replace a saved account with a new guest because of a bad connection
- If the saved sign-in could not be restored only because the network failed (for example while the token needed a refresh), the app used to start a new guest over it. `AuthContext.restoreSession` now shows the retry screen instead (retry reads the saved session again); the first `INITIAL_SESSION` event is ignored so the two sources cannot disagree; old failure messages are cleared when a player arrives.
- Audit notes (not changed): guest accounts are created for every first visit including bots (cleanup keeps them 30 days: `delete_inactive_guests`); `/ad-test` and its IMA files are still in the repo.

## 2026-12-21 — Old ad code removed
- Deleted the private `/ad-test` page (`features/adtest/`), its route in `main.tsx`, its `vercel.json` header and rewrite and the robots.txt line; deleted the Google IMA player files (`ima.d.ts`, `loadImaSdk.ts`) and the HilltopAds VAST tag / IMA URL from `adConfig.ts`; removed unused video-player CSS.
- `index.html`: removed the HilltopAds meta tag and the two older ExoClick verification tags (the newest ExoClick tag is kept until that account is closed).
- The game's only ad path is now `RewardedAdModal` + `features/ads/playgama.ts` + the `rewarded-ad` edge function.

## 2026-12-24 — Visit statistics with Vercel Web Analytics
- New `src/lib/analytics.ts`: loads Vercel's own script (`/_vercel/insights/script.js`) in production only, skipped on `/admin`; same script the `@vercel/analytics` package injects, loaded directly so there is no new dependency and `package-lock.json` stays valid. Started from `main.tsx`.
- Cookie-free, so no consent banner is needed. `public/privacy.html` has a new "Visit statistics" line (updated December 24, 2026).
- To see numbers: Vercel dashboard > the project > Analytics > Enable (once). Data appears after the next deploy and some visits. Ad blockers hide a small share of visitors.
- Game numbers (players, rounds, ad completions) in the admin dashboard are postponed by the owner.

## 2026-12-24 — Audit fixes (7 bugs found by reading the code and running the migrations on a local Postgres)
- The full audit found no critical problems: all 37 migrations apply cleanly, every table has RLS, every security-definer function pins `search_path`, all 22 `admin_*` functions refuse guests and players, account deletion leaves no rows behind, no secret was ever committed. Not changed yet (to discuss): ad farming / unlimited open ad sessions, reserved display names, CSP and the admin page sharing an origin with the ad script, raw error text from `rewarded-ad`, unpinned supabase-js import in the edge functions.
- `useCaptcha`: the check's box now exists in the render where the check appears (status derived from the key) and the widget looks again if the box is missing; before, switching from "create account" to "sign in" or back from password reset could leave the button on "checking" forever.
- `SuggestionsPage`: the sign-in dialog only shows while the player is still a guest, so it closes after signing in.
- `AuthContext.sameUser` also compares the profile data, so a renamed display name shows at once.
- `GamesPage`: a failed progress refresh after a run started no longer drops the run (and its heart); the play page opens first and the card marks refresh in the background (merged under newer local results).
- `ChallengePlayPage`: guesses update the board with a functional update and read the latest board from a ref, so a hint revealed at the same moment is not lost; a retry reports its new run (`onRunChange`) so leaving abandons the open run, not the finished one.
- `RewardedAdModal`: the back button cannot close the screen while the reward is being added; the reward session request is remembered so it is not created twice.

## 2026-12-24 — One open ad session per player + cleanup (migration `202612240001_one_open_ad_session.sql`)
- `start_ad_reward_session` now deletes the player's own unclaimed sessions before creating one, so there is at most one open session per player (before, one guest could create thousands of unused rows). Claimed sessions are kept. Closing an ad and tapping again simply replaces the session.
- `private.cleanup_ad_sessions()` runs daily at 03:47 UTC (pg_cron job `cleanup-ad-sessions`): removes unclaimed sessions older than 1 hour (claims are only allowed for 15 minutes) and claimed sessions older than 90 days. Added an index on `rewarded_ad_sessions(user_id)`.
- Tested on a local Postgres 16: 200 starts leave 1 open row; claim still works; a replaced session cannot be claimed; cleanup removes exactly the old rows; players cannot call the cleanup function.
- Run the migration in the Supabase SQL editor (needs pg_cron, already enabled). Not done on purpose: a minimum gap between claims and ad verification (decided by the owner).

## 2026-12-24 — Reserved display names (migration `202612240002_reserved_names.sql`)
- Names are still allowed to repeat (each player has a unique public number). New rule: a name is refused when, ignoring capitals, spaces, punctuation, Arabic diacritics and look-alike tricks (0/1/3/4/5/7/@/$, أ إ آ, ة, ى, Arabic digits), it equals or starts/ends with a staff or game word (admin, administrator, moderator, support, official, staff, topten, top10, playtopten, ادمن, الادارة, الدعم, توب تن, توب 10, توب١٠), or equals one of: mod, owner, system, root, bot, null, undefined, مدير, المدير, مشرف, المشرف, مالك, النظام. The lists are two arrays in `private.display_name_allowed`.
- Enforced on the server in three places: `change_display_name` (admins exempt), a new `before insert` trigger on `auth.users` (sign-up) and `private.protect_display_name` (first name set directly, for example when a guest becomes an account). Sign-up names also get a 20-character and no-control-characters limit on the server (before, sign-up had no server check at all). Existing names are not touched; the query in the migration's last comment lists them.
- App: `AuthDialog` asks `check_display_name` before sign-up and shows «هذا الاسم غير متاح، اختر اسماً آخر.»; `NameDialog` maps the server message to the same text.
- Tested on a local Postgres 16 with about 80 names (blocked tricks, allowed normal names such as Moderate, Modern, Robot), sign-up, guest upgrade, rename, admin rename, and a metadata refresh that keeps the name.

## 2026-12-24 — Readable ad errors
- `supabase/functions/rewarded-ad`: only five known database messages are passed on (the ones the app translates); anything else is logged on the server and answered with a plain «Reward request failed.» (status 500). Bad JSON gets «Invalid request.». **The function must be deployed again for this part** (Supabase dashboard, Edge Functions, rewarded-ad, or `supabase functions deploy rewarded-ad`).
- `hearts/api.ts`: a request that never got an answer shows the connection message; a relay failure shows «الخدمة غير متاحة مؤقتاً»; an invalid session shows «انتهت جلستك…»; unknown server text is no longer shown (fallback message instead). The unused daily-limit message was removed.
- `games/catalog.ts`: hint errors «Challenge run was not found.», «There is nothing left to reveal.», «Sign in is required.» now have Arabic messages.
- `RewardedAdModal`: the small English line with the ad network's own error text is gone (it still goes to the browser console). New messages: no ad available, the ad took too long (check the connection), the ad network reported a problem, script blocked (check the connection or ad blocker).

## 2026-12-25 — Hotfix: guests could not be created (migration `202612250001_fix_auth_trigger_permissions.sql`)
- Cause: the two triggers from `202612240002_reserved_names.sql` (`validate_new_user_name`, `protect_display_name`) ran with the rights of the caller, Supabase's login service, which cannot use the `private` schema: every new guest or sign-up failed with "permission denied for schema private". My local tests missed it because they ran as a superuser.
- Fix: both functions are now `security definer` (`alter function` in the new migration; the reserved-names migration was changed too, so a fresh database gets it right). Reproduced and verified on the local Postgres by inserting and updating `auth.users` as a login-service-like role (guest insert, sign-up, reserved name refused, guest upgrade, unrelated metadata update).
- Lesson: test triggers and functions on `auth` tables as the role that really calls them, not as a superuser.

## 2026-12-25 — Guided tour on the home screen (branch `feature/home-tour`, not merged to main yet)
- New `src/features/tour/`: `HomeTour` (dimmed screen, one element lit up, a card placed next to it below or above, next / back / skip, step counter and dots, Escape closes, focus stays inside the card), `tourSteps.ts` (10 steps: welcome, play button, how a challenge works, hearts, daily challenge, leaderboard, games tab, suggestions tab, profile card, help button), `HelpButton` (pixel question mark next to the settings gear, reopens the tour from step 1), `tourSeen.ts` (first visit flag in localStorage with a fallback in memory).
- Targets are marked with `data-tour` attributes (play and daily buttons, hearts meter, profile corner, home leaderboard, nav items, help button). A step whose target is not on the page is skipped. The card is drawn through a portal into `document.body`.
- Opens by itself 0.7 s after the home screen first appears and is marked as seen at that moment, so it does not come back. Settings is not part of the tour on purpose.
- The old "كيف ألعب" page and its bottom tab were removed (the nav now has 4 tabs), together with its CSS, its two icons and its rules in `mobile.css`. TODO item 47 ticked.
- Not compiled or run: needs a look on the preview (phone and PC): card placement for every step, the help button next to the gear on a 360 px wide phone, the 4-tab nav.

## Play screen header fix (phone and PC)
- The play screen content was moved up 8px and the header had a fixed height, so a long game name or the "found x of 10" line spilled behind the hints and mistakes row.
- Now the header grows with its content, the content is no longer shifted up, and the game name is smaller and stays on one line (cut with "…" if still too long).
- Check: open a game with a long name on a phone; the name and the "found" line sit fully above the hints row.


## Long answers on the play screen
- An answer longer than 14 letters is now written smaller on up to two lines inside the same box (no more "…" for most answers).
- Tapping it (or hovering on PC) shows the full answer in a box above it; tapping again or tapping elsewhere closes it.
- Check: find an answer with a long name; it fits in two lines, and a tap shows the whole text.
