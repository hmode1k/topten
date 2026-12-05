# Notice for an expired or already-used email link

## Problem
When a player opens a reset (or confirmation) link that has expired or was already used (some email
programs open links to scan them), Supabase sends them back to the site with an error in the address.
The app ignores it, so the player just sees the normal welcome screen with no explanation.

## Behavior
- [x] If the page is opened with an "expired link" error in the address, a small dialog explains: the link expired or was already used, and a new one can be requested ("نسيت كلمة السر؟").
- [x] The dialog has one button; closing it removes the error from the address so a reload does not show it again.
- [x] It shows over whatever screen is behind it (welcome dialog, home, loading).
- [x] Normal opens (no error in the address) are unchanged.

## Files
- `src/lib/supabase.ts`: remembers the error (read before the client cleans the address).
- `src/features/auth/LinkExpiredNotice.tsx` (new) and `src/App.tsx`: the dialog.
- No database, migration, dependency or auth-provider changes.

## Pieces
1. [x] Plan (this file).
2. [x] Detect the error and show the dialog.
3. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: request a reset, open the link, then open the same link again: the dialog appears.
  You can also add `#error=access_denied&error_code=otp_expired` to the site address.

## Questions
- None. Only the "expired" error is handled; other link errors are left as they were.
