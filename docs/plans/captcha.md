# CAPTCHA (Cloudflare Turnstile) on guest sign-in (to-do item 2)

## Behavior
- [x] Guest sign-in, email sign-in, email sign-up and password-reset requests send a one-time Turnstile token; Supabase checks it.
- [x] Mostly invisible: the check box appears at the bottom of the screen only if Cloudflare needs a tap.
- [x] Guest upgrade (updateUser), Google sign-in and linking are not checked by Supabase's CAPTCHA, so no token is sent there.
- [x] With no site key set (`VITE_TURNSTILE_SITE_KEY` empty) nothing changes, so the app works before setup.
- [x] A failed check shows an Arabic message.

## Setup outside the code (do these together, in this order)
1. Cloudflare dashboard, Turnstile, Add widget: name Topten, hostnames = the Vercel domain (and the real domain later; `localhost` for testing), mode Managed. Copy the Site Key and Secret Key.
2. Vercel project, Settings, Environment Variables: `VITE_TURNSTILE_SITE_KEY` = the Site Key (all environments); redeploy. Also put it in `.env.local` for local runs.
3. Supabase, Authentication, Attack Protection: enable CAPTCHA, provider Cloudflare Turnstile, paste the Secret Key, save.
   Do step 2 before step 3, or sign-in breaks until the redeploy finishes.
4. Supabase, Authentication, Rate Limits: lower "Rate limit for anonymous users" (per hour per IP) to something like 10.
5. SQL editor: run `supabase/migrations/202612060001_delete_inactive_guests.sql` after enabling pg_cron.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: continue as a guest; sign in; sign up; request a reset. All should still work. Turn the widget's hostname off to see the failure message.

## Questions
- None.
