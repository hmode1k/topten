# Public profiles

- Every player with an account gets a short public number (`player_public_ids`, a plain counter). The real account id never leaves the server. Guests do not get one.
- Link: `/user/<number>` (Vercel rewrites `/user/*` to the app). Opening a profile from the leaderboard pushes that address; the back button returns to the leaderboard. A shared link opened by someone without a session shows the guest welcome window first, then the profile.
- Server: migration `202612070015_public_profiles.sql`: the ids table, a backfill, a trigger that assigns an id to new accounts (it can never block a sign-up), `get_public_profile(number)` (returns nothing for guests, banned players and admins; no email, no account id) and `get_leaderboard` (admins hidden again, public number added to each row). It replaces `202612070014`.
- Shows: name, avatar, member since, overall rank, solved (all time and this week), best win streak, best daily streak, games played, win rate, fastest win, days played.
- Not included: a share button (task 36), hiding a profile on request.
