# توب تن — launch to-do list

Ranked from most to least important. Work top to bottom, one item per branch, small commits.
Tick the box when an item is merged to `main`.

## Tier 1 — must be done before launch

- [ ] 1. **Finish rewarded ads.** Pick the working ad setup, add the server-side reward flow (start / claim with minimum watch time, cooldown, daily cap), put the reward button where hearts run out, remove the test pieces (ad on the leaderboard nav button, on-screen debug lines, hardcoded tag URL → env variable).
- [ ] 2. **Guest account abuse protection.** CAPTCHA (e.g. Turnstile) on anonymous sign-in, plus limits so new guests can't farm hearts or ad rewards.
- [ ] 3. **Email confirmation back on + custom SMTP.** Supabase's built-in email has a very low hourly limit. Test sign-up, guest upgrade and the redirect links on the real domain.
- [ ] 4. **Password reset ("forgot password") flow.** Check whether it exists; build it if not.
- [ ] 5. **Fix sizing for mobile phones.** Test small and tall/short screens; make sure each page still fits one screen with no scrolling.
- [ ] 6. **Settings page.** Done: gear + modal (sound switch, legal links, log in/out), English privacy policy and terms at `/privacy.html` and `/terms.html`. Still to do: fill in the contact email in both pages, have a lawyer or template service review them, and add a short "by continuing you agree" link in the sign-up dialog.
- [ ] 7. **Real content check.** Enough categories and challenges with real answers in Supabase; no demo-only data visible to players.
- [ ] 8. **Supabase dashboard checks.** Only `public` exposed, Site URL and Redirect URLs list only the real domain(s) (including the new student-pack domain), minimum password length 8. Run migration `202611300005` and `202612010001`.
- [ ] 9. **End-to-end phone testing** (Android Chrome and iPhone Safari): sign up, play, win, lose, leave, ads, profile, log out.

## Tier 2 — should be done for launch

- [ ] 10. **Hearts UX: show the lost heart on the lose screen.**
- [ ] 11. **Hearts UX: countdown to when hearts reset/refill.**
- [ ] 12. **Fix the fonts** (consistent Arabic font across the app, loading and fallback).
- [ ] 13. **Make the daily challenge button on the home screen work.**
- [ ] 14. **Replace the "اليوم" (daily) button in the bottom nav with a new page where players suggest challenges** (form, database table with RLS, rate limit, a way for you to review them).
- [ ] 15. **Leaderboard.** Build it, or hide the nav button until it exists. No buttons that do nothing at launch.
- [ ] 16. **Security headers on Vercel** (needs a `vercel.json`).
- [ ] 17. **Error and loading states** for network or Supabase failures during sign-in, start, guess and ads.
- [ ] 18. **Rate limit the guess function** on the server.
- [ ] 19. **CI on GitHub** (typecheck, lint, build, tests on every push) and add real tests.

## Tier 3 — soon after launch

- [ ] 20. **English language option.** Needs a translation layer and LTR/RTL handling; do it after the settings page, fonts and mobile sizing are done.
- [ ] 21. **Error monitoring** (free Sentry-type tool).
- [ ] 22. **Basic analytics** (players, completed rounds, ad completion rate).
- [ ] 23. **Profile "last games" section** (currently empty placeholders).
- [ ] 24. **Admin dashboard** for adding challenges and answers.

## Tier 4 — polish

- [ ] 25. Share preview (Open Graph tags + image), icon, page description.
- [ ] 26. Compress the win/lose videos and audio for mobile data.
- [ ] 27. Accessibility pass (focus states, contrast, labels, reduced motion).
- [ ] 28. Native-speaker review of all Arabic text for a consistent tone.

## Notes

- Ads can only be judged on the real domain; the network verified the Vercel domain. Re-verify when the student-pack domain is connected.
- Already done: security hardening, profile page, stats freeze after a win (migration still to run), leave-challenge warning.
