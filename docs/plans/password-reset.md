# Password reset ("forgot password")

## Behavior
- [x] The login form has a "نسيت كلمة السر؟" link. It opens a small form where the player enters their email.
- [x] Sending it asks Supabase to email a reset link. The answer is always the same message ("if this email has an account, we sent a link"), so the app never reveals whether an account exists.
- [x] Too many requests in a row shows a friendly "wait a minute" message.
- [x] Opening the link in the email brings the player back to the site and shows a "new password" screen (password twice, at least 8 characters) instead of the normal screens.
- [x] Saving signs the player in with the new password and shows a success message with a continue button.
- [x] The new-password screen has a cancel button that signs out.
- [x] A new password equal to the old one, or an expired link, shows a clear message.
- [x] Guest and Google-only accounts are not affected (they have no password).

## Files and data
- `src/lib/supabase.ts`: remembers whether the page was opened from a recovery link (read before the client cleans the address).
- `src/auth/AuthContext.tsx`: `passwordRecovery` flag (set by the recovery link or the `PASSWORD_RECOVERY` event) and `finishPasswordRecovery()`.
- `src/features/auth/PasswordRecoveryDialog.tsx` (new) and `src/App.tsx`: the new-password screen.
- `src/features/auth/AuthDialog.tsx`: the forgot-password link and form.
- `src/App.css`: styles for the link and the success message.
- No database, migration, dependency or auth-provider changes in the code.

## Supabase settings needed (dashboard, not code)
- The site address must be in Authentication, URL Configuration (Site URL / Redirect URLs); the reset link returns to `window.location.origin`.
- Until custom SMTP is set up, the built-in sender only delivers to Supabase team members and is limited to 2 emails per hour; test with the owner's own email.

## Pieces
1. [x] Plan (this file).
2. [x] Recovery state in `supabase.ts` and `AuthContext`.
3. [x] New-password screen and wiring in `App`.
4. [x] Forgot-password link and form in `AuthDialog`.
5. [x] Docs (progress, to-do, setup notes in the to-do list item 3).

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: request a reset for the owner's team email; open the link; set a new password; sign out and in with it.
  Also: request twice quickly (friendly message), reuse the old password (message), open an old link (message).

## Questions
- None. Arabic wording follows the existing dialect of the sign-in dialog; the owner reviews it.
