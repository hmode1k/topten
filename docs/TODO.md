# توب تن — launch to-do list

Ranked from most to least important. Work top to bottom, one item per branch, small commits.
Tick the box when an item is merged to `main`.

## Tier 1 — must be done before launch

- [x] 2. **Guest account abuse protection.** (Code done; the dashboard steps are in `docs/plans/captcha.md`.) CAPTCHA (e.g. Turnstile) on anonymous sign-in, plus limits so new guests can't farm hearts or ad rewards.
- [ ] 3. **Email confirmation back on + custom SMTP.** Supabase's built-in email has a very low hourly limit. Test sign-up, guest upgrade, **password reset** and the redirect links on the real domain, with a real (non-team) email. Steps: pick a provider (Brevo: 300/day free), add its DNS records to the domain, enter SMTP host/port/user/password/sender in Supabase (Authentication, SMTP), raise the email rate limit (30/hour after custom SMTP), turn "Confirm email" on, add the domain to Redirect URLs, and optionally set Arabic email templates.
- [x] 5. **Fix sizing for mobile phones.** (Done for home, games, how to play, play screen and suggestions; phone-only rules in `src/mobile.css`.) Test small and tall/short screens; make sure each page still fits one screen with no scrolling.

## Tier 2 — should be done for launch

- [x] 11. **Hearts UX: countdown to when hearts reset/refill.**
- [x] 12. **Fix the fonts** (consistent Arabic font across the app, loading and fallback).
- [x] 14. (Code done; run migration `202612060002_suggestions.sql` in Supabase. Review by hand: `docs/reviewing-suggestions.md`.) **Replace the "اليوم" (daily) button in the bottom nav with a new page where players suggest challenges** (form, database table with RLS, rate limit, a way for you to review them).
- [x] 15. **Leaderboard.** Build it, or hide the nav button until it exists. No buttons that do nothing at launch.
- [x] 16. **Security headers on Vercel** (needs a `vercel.json`).
- [x] 17. **Error and loading states** for network or Supabase failures during sign-in, start, guess and ads.
- [ ] 19. **CI on GitHub** (typecheck, lint, build, tests on every push) and add real tests.

## Tier 3 — soon after launch

- [ ] 20. **English language option.** The language buttons exist in settings (English is disabled). Needs a translation layer and LTR/RTL handling; do it after the fonts and mobile sizing are done.
- [ ] 21. **Error monitoring** (free Sentry-type tool).
- [ ] 22. **Basic analytics** (players, completed rounds, ad completion rate).
- [x] 23. **Profile overhaul** (streak, 14-day roadmap, progress per category, regrouped stats, hearts timer; needs migration `202612070004_profile_overview.sql`; see `docs/plans/profile-overhaul.md`).
- [x] 24. **Admin dashboard** for adding challenges and answers (see `docs/admin-dashboard.md`; needs the migration run + admin added).

## Tier 4 — polish

- [x] 25. Share preview (Open Graph tags + image), icon, page description. (Done; see `docs/plans/share-preview.md`.)
- [x] 26. Compress the win/lose videos and audio for mobile data. (Checked: all media is about 250 KB in total; nothing to do.)
- [x] 27. Accessibility pass (focus states, contrast, labels, reduced motion). (Done without style changes; contrast and tap sizes left out, see `docs/plans/accessibility.md`.)

- [x] 31. **Avatars** (DiceBear pixel-art, 24 avatars, 8 locked; see `docs/plans/avatars.md`; needs migration `202612070009_avatars.sql`).

## Added by the owner (in this order)

- [ ] 28. **Fix the ads filter.** (Details to confirm: what exactly is wrong with it.)
- [x] 29. **Hearts refill: 1 heart every 2 hours** instead of 3 hearts every 12 hours (server refill rule, the timer on home and profile, and the text that mentions 12 hours).
- [x] 32. **Rewrite all the texts in the game.** Many of the Arabic texts read oddly or need changing: go through every screen (home, game, results, settings, auth, profile, errors, admin is optional) and rewrite them in natural, consistent Arabic (the owner's Syrian/simple tone where it fits). Collect all texts first, agree on the list with the owner, then change them in one pass.
- [x] 33. **Fix the challenge playing screen on PC.** The game screen is built for phones; check and fix the layout on wide screens (sizes, centering, keyboard use).
- [x] 34. **Show wrong answers on the challenge playing screen.** Display the wrong guesses the player already tried (and the strike count) so they can see what they used.
- [x] 35. **Hint button.** Done: 1 free hint per game, then up to 2 more by watching a rewarded ad (hard cap 3), enforced in `reveal_hint` and `claim_ad_hint` (migration `202612070018`). The button shows `1/1` when a hint is ready and a green "إعلان" badge when an ad is needed.
- [x] 37. **Let players change their username.** Needs a server-side rule (length, allowed characters, uniqueness, maybe a cooldown) and an edit field on the profile.
- [x] 38. **Fix the scroll bars everywhere.** (Done: slim dark global style in `src/index.css`.) Check every page and dialog on phone and PC (home, games, play screen, profile, public profile, leaderboard, how to play, suggestions, settings and other dialogs, admin) for ugly, doubled, missing or wrongly placed scroll bars, and make them consistent.
- [x] 39. **Fix the category selection in the suggestion box.** (Done: the list is now a drop-down that opens when the field is tapped.)
- [x] 40. **Fix the suggested category not showing up through a challenge.** (Done: migration `202612070019`.) A category suggested together with a challenge does not appear. (Details to confirm: where it should appear, the admin review list or the suggestions form.)
- [x] 41. **Change the font.** (Done: Cairo everywhere; one place to change, see `docs/PROGRESS.md`.)

## Notes

- When the student-pack domain is linked, add it to Supabase Site URL and Redirect URLs (Authentication, URL Configuration) and keep only real domains there.
- Ads can only be judged on the real domain; the network verified the Vercel domain. Re-verify when the student-pack domain is connected.
- Decided by the owner: no guess rate limit or anti-cheat delay (item 45 removed). Guesses stay as fast as the server allows so the game can be speedrun; wrong guesses are limited by strikes and runs cost hearts (or ads, which is the intended way to earn).
- Decided by the owner: no smarter typo matching on the server (item 51 removed); the AI-generated aliases cover it.
- Not run here (no network): `npm run typecheck`, `npm run build`, `npm test`. Run them before relying on any change.

## Done

- Password reset: "forgot password" link and form, and the new-password screen opened by the email link (see `docs/plans/password-reset.md`). Real emails to non-team addresses need item 3.
- Guess limit: normal guesses are unlimited; empty and already-found guesses are free 10 times per run, then count as strikes; "already guessed" message (migration `202612050001`).
- Daily challenge: home button with tick/x, one try for today's challenge, past days in the daily category (migration `202612040001`, adding dailies: `docs/adding-daily-challenges.md`).
- Rewarded ads: server-side start/claim flow, reward button where hearts run out, test pieces and the on-screen diagnostics removed, no daily limit on ad hearts.
- Lose screen shows the player's hearts with the lost heart breaking (clip `public/videos/heart-break.webm`).
- Security hardening (guess length limit, `.env` ignored, pagehide handler removed, config error screen).
- Profile page with stats, win-rate bar, guest/logged-in states.
- Stats freeze after a win (migrations `202611300005` and `202612010001` run in Supabase).
- Warning before leaving an unfinished challenge (in-app back, nav, browser back, tab close).
- Settings modal on the home screen: gear button, sound switch, language buttons (English disabled), log in / log out.
- English Privacy Policy and Terms of Use as public pages (`/privacy.html`, `/terms.html`), linked from settings.

## Later

- [ ] 30. **Infinite hearts from the admin dashboard**: a switch per player in the players tab that gives unlimited hearts (needs a server flag that the heart functions respect, and a mark in the UI).
- [ ] 49. **Calendar cap at launch:** in the full calendar window, let players go back to the first daily challenge (not just their first game), so older titles can be browsed. Do it when the real launch data exists (needs the date of the earliest daily from the server).
- [x] 50. **AI alias suggestions** in the admin editor (done and working; Groq, model chosen automatically).
- [ ] 52. **Near-miss log**: show wrong guesses per challenge in the admin with a one-click "add as alias".
- [ ] 36. **Share button for profiles.** Profiles already have links (`/user/<number>`); what is left is a share / copy-link button on a profile (and maybe a share card).

## Added from the suggestions (approved by the owner)

- [x] 42. **Report a problem and contact support** in the settings menu. Done: in-app report form (type, headline, explanation, optional screenshot, email for guests; accounts use their own email) saved in `reports` and read in the admin "البلاغات" tab (migration `202612070022`). The support email link shows when `VITE_SUPPORT_EMAIL` is set (Vercel environment variable).
- [ ] 43. **Sound effects** for correct, wrong and win (the sound switch already exists in settings) and an optional vibration toggle.
- [x] 46. **Account deletion by the player.** Done: settings has "حذف الحساب" (accounts only, not guests or admins); the player types their password (checked on the server; accounts without a password type «حذف»); the account is deleted after 7 days and can be cancelled from settings meanwhile; a daily job removes the accounts and all their data (migration `202612160001`; see `docs/plans/account-deletion.md`).
- [ ] 47. **Tutorial or first-time hint** explaining how the game works on the first visit.
- [ ] 48. **Daily reminder / notifications** (later, once there is a stable player base).

## Bugs

- [x] B1. **The admin dashboard refreshes when you change browser tab and come back,** which loses what you were typing or editing.
- [x] B2. **The Cloudflare check (Turnstile) takes too long and appears in the wrong place.**

## Right before launch / after launch (far down the list)

- [ ] 44. **Backups**: confirm Supabase backups are on (or export the database regularly) before launch.
  (Notes from our talk: check Supabase Dashboard > Database > Backups for what the plan gives; ideas are an admin export/import of challenges as JSON, a Supabase Pro plan, or an encrypted scheduled `pg_dump` once the repo is private.)
