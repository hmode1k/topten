# Profile overhaul (to-do item 23)

## Idea
Replace the empty "last games" placeholders with real data: a daily streak, a day-by-day roadmap and progress per category;
regroup the stat tiles; show the hearts timer next to the hearts; remove the email from the header.

## Behavior
- [x] Header: name, hearts and the refill timer (same look and logic as the home screen). No email.
- [x] Streak: current streak (days in a row with at least one win; stays alive until the end of today, goes back to 0 after a missed day) and the best streak ever.
- [x] Roadmap: last 14 days. Tick = won that day, X = played but did not win, dash = missed, highlighted = today. Days before the first game are empty.
- [x] Stat tiles (2 columns): played, won, lost, win rate (with a small bar), fastest win, days played.
- [x] Progress per category: solved / total with a bar, and the overall solved count. The daily category is not counted.
- [x] The page scrolls (it no longer has to fit one screen).
- [x] Works for guests too (their own data). If the new data cannot load, the old stats still show.

## Data (migration `202612070004_profile_overview.sql`)
- `get_profile_overview(p_days)`: returns streaks, the day list, category progress, fastest win, days played. Days are Damascus days (same as the daily challenges). Reads only the caller's own runs.
- A day counts as won when a run was won that day (replaying an already-won challenge also counts).

## Files
`supabase/migrations/202612070004_profile_overview.sql`, `src/features/profile/` (`ProfilePage.tsx`, `api.ts`, `overview.ts`, `profile.css`, new `ProfileIcons.tsx`), `src/features/hearts/useRefillCountdown.ts` (moved out of `PlayerStatusBar.tsx`).

## Pieces
1. [x] Plan. 2. [x] Migration. 3. [x] Countdown hook shared. 4. [x] Page and styles. 5. [x] Docs.
