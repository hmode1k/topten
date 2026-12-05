# Daily challenge

## Behavior
- [x] One new challenge per day (day changes at midnight Damascus time).
- [x] The home "تحدي اليوم" button opens today's challenge (same play screen, hearts and guessing as any challenge).
- [x] Today's daily can be started only once per player. Leaving it unfinished counts as a loss, like any challenge.
- [x] After playing, the home button shows a tick (won) or an x (lost), and tapping it shows when the next challenge arrives.
- [x] If no challenge is scheduled for today, the button says so instead of breaking.
- [x] Past dailies live in a new "التحديات اليومية" category on the Games page, newest first, with the date on each card.
- [x] Once a daily is in that list (the next day) it follows the normal rules: replays are allowed, games and losses are counted, and nothing changes after a win. Its tick or x carries over.

## Files and data
- Migration `202612040001_daily_challenges.sql`: `challenges.daily_date` column, the "daily" category, a trigger that fills in category and ordering from the date, a changed read policy (future and today's dailies are hidden from the table), `private.damascus_today()`, `get_today_challenge()`, and the once-only rule inside `start_challenge_run`.
- No new tables. No new dependencies. No auth changes.
- Code: `catalog.ts` (API), `data.ts` (type and date format), `GamesPage.tsx` (start the daily from the home button), `HomePage.tsx` and `App.tsx` (button and wiring), `ChallengeCard.tsx` (date), `ChallengePlayPage.tsx` (no retry for today's daily).
- Daily challenges are added in Supabase with the SQL template in `docs/adding-daily-challenges.md`.

## Pieces
1. [x] Plan (this file).
2. [x] Migration.
3. [x] API function and types.
4. [x] Games page can start today's daily.
5. [x] Home button, result mark and notices.
6. [x] Date on past daily cards.
7. [x] No retry for today's daily on the play screen.
8. [x] Docs (template and progress).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: run the migration, add a daily dated today, open it from the home button, lose or win, check the tick or x, try to open it again, and check it appears in the daily category the next day.

## Questions
- None open. Chosen defaults: day changes at midnight Damascus time; no challenge today shows a "coming soon" notice.
