# Leaderboard

- Rank = number of different challenges a player solved (a challenge counts once, on its first win). Two boards: this week (since Monday, Damascus time) and all time.
- Ties: whoever reached the number first ranks higher.
- Only players with an account appear (no guests, banned players or admins). The server returns only rank, name, avatar and count (no ids or emails).
- Server: `public.get_leaderboard(p_period, p_limit)` in `202612070011_leaderboard.sql`. Needs to be run by hand in the Supabase SQL editor.
- UI: new page `src/features/leaderboard/`, enabled from the bottom navigation. Podium for the top 3, list below, the player's own row pinned at the bottom if outside the top 50.
- Later ideas: tap a row to open that player's profile (ties to shareable profiles), best-streak boards.
