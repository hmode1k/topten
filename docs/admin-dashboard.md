# Admin dashboard (`/admin`)

Page at `https://<your site>/admin`. Not linked anywhere, not indexed (`noindex` meta + `X-Robots-Tag` header).

## How access works
- You sign in with a real Supabase email + password account. Guests are refused.
- The account must be listed in `private.admins`. Every `admin_*` database function checks this itself,
  so even someone who calls the API directly is refused. The service role key is never used in the browser.

## One-time setup
1. Create the admin account: sign up normally on the site (or Supabase dashboard, Authentication, Users, Add user, with "Auto confirm").
   A separate account used only for admin is recommended.
2. Run `supabase/migrations/202612070001_admin_dashboard.sql` in the Supabase SQL editor.
3. Add yourself (replace the email):
   ```sql
   insert into private.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
4. Open `/admin` and sign in.

## What it does
- **الاقتراحات**: pending / approved / rejected. Approve (creates the category if new, creates and publishes the challenge with its
  10 answers and aliases, keeps the suggester's name), reject (optional reason), or edit first (headline, description, category,
  difficulty, answers with aliases, order with the arrows).
- **التحديات والفئات**: list with category filter and title search; edit, publish/hide, delete (warns that player progress and runs
  are deleted too), add new with aliases and an optional daily date. Categories: add, rename, reorder (number), hide, delete
  (only when empty; "daily" is protected).
- **اليومية**: the next 30 days (and later ones) with the scheduled challenge per day or "empty" + add; edit, delete, unschedule; past dailies; and "schedule many at once" (pick existing 10-answer challenges in order, they take consecutive free days). Needs migration `202612070002_admin_dailies.sql`. One daily per day (Damascus time).
- **اللاعبون**: all accounts (guests too) with name, email, sign-in method (guest / email / Google), games and wins, joined and last seen; search (email, name or id) and filters; rename, reset hearts, ban / unban (signs them out), delete (everything of theirs goes, typed confirmation). Admin accounts cannot be banned or deleted from here. Needs migration `202612070007_admin_players.sql`.
- Aliases: type them after each answer separated by commas.

## Notes
- A published challenge must have exactly 10 answers (the database enforces it).
- Optional later: require MFA for admins (`aal2` check inside `private.is_admin()`).
