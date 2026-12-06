# Security headers on Vercel (to-do item 16)

## What is added (`vercel.json`, applies to every page)
- `X-Content-Type-Options: nosniff`: browsers must not guess file types.
- `X-Frame-Options: DENY`: other sites cannot show ours inside a frame (clickjacking).
- `Referrer-Policy: strict-origin-when-cross-origin`: other sites only see our domain, not full addresses.
- `Permissions-Policy`: camera, microphone, location and payment are switched off (the game uses none of them).
- `Strict-Transport-Security: max-age=31536000`: browsers stay on https for a year.

## Left out on purpose
- A full Content-Security-Policy: the app loads the ad SDK and video from HilltopAds, Cloudflare Turnstile, Google Fonts and Supabase, and an ad network can load from many hosts, so a strict policy would break ads. Revisit later with report-only mode.
- Cross-Origin-Opener-Policy: it can break the Google sign-in and some ad flows.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual after deploy: open the site, then check the response headers in the browser dev tools (Network tab, first request), or at securityheaders.com. Check that sign-in, an ad and a Google sign-in still work.

## Questions
- None.
