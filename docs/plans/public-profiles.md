# Public profiles

- Every player with an account gets a short public number (`player_public_ids`, a plain counter). The real account id never leaves the server. Guests do not get one.
- Link: `/user/<number>` (Vercel rewrites `/user/*` to the app). Opening a profile from the leaderboard pushes that address; the back button returns to the leaderboard. A shared link opened by someone without a session shows the guest welcome window first, then the profile.
- Server: migration `202612070015_public_profiles.sql`: the ids table, a backfill, a trigger that assigns an id to new accounts (it can never block a sign-up), `get_public_profile(number)` (returns nothing for guests, banned players and admins; no email, no account id) and `get_leaderboard` (admins hidden again, public number added to each row). It replaces `202612070014`.
- Shows the same as the player's own profile (shared component `ProfileSections.tsx`): win streak, daily streak, the last 14 daily results, last 3 games, stats and progress per category, plus name, avatar, member since and overall rank. No hearts, no account section. Data comes from `get_public_profile` (migration `202612070016_public_profile_full.sql`, which replaces the one in `0015`).
- Not included: a share button (task 36), hiding a profile on request.
