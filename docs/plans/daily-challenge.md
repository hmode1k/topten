# Daily challenge

## Behavior
- [ ] One new challenge per day (day changes at midnight Damascus time).
- [ ] The home "تحدي اليوم" button opens today's challenge (same play screen, hearts and guessing as any challenge).
- [ ] Today's daily can be started only once per player. Leaving it unfinished counts as a loss, like any challenge.
- [ ] After playing, the home button shows a tick (won) or an x (lost), and tapping it shows when the next challenge arrives.
- [ ] If no challenge is scheduled for today, the button says so instead of breaking.
- [ ] Past dailies live in a new "التحديات اليومية" category on the Games page, newest first, with the date on each card.
- [ ] Once a daily is in that list (the next day) it follows the normal rules: replays are allowed, games and losses are counted, and nothing changes after a win. Its tick or x carries over.

## Files and data
- Migration `202612040001_daily_challenges.sql`: `challenges.daily_date` column, the "daily" category, a trigger that fills in category and ordering from the date, a changed read policy (future and today's dailies are hidden from the table), `private.damascus_today()`, `get_today_challenge()`, and the once-only rule inside `start_challenge_run`.
- No new tables. No new dependencies. No auth changes.
- Code: `catalog.ts` (API), `data.ts` (type and date format), `GamesPage.tsx` (start the daily from the home button), `HomePage.tsx` and `App.tsx` (button and wiring), `ChallengeCard.tsx` (date), `ChallengePlayPage.tsx` (no retry for today's daily).
- Daily challenges are added in Supabase with the SQL template in `docs/adding-daily-challenges.md`.

## Pieces
1. [ ] Plan (this file).
2. [ ] Migration.
3. [ ] API function and types.
4. [ ] Games page can start today's daily.
5. [ ] Home button, result mark and notices.
6. [ ] Date on past daily cards.
7. [ ] No retry for today's daily on the play screen.
8. [ ] Docs (template and progress).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: run the migration, add a daily dated today, open it from the home button, lose or win, check the tick or x, try to open it again, and check it appears in the daily category the next day.

## Questions
- None open. Chosen defaults: day changes at midnight Damascus time; no challenge today shows a "coming soon" notice.
