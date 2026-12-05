# Google sign-in fix and guest cleanup (part of to-do item 2)

## Behavior
- [x] Google "sign in" from a guest session signs in to the existing account (the guest is left behind). Only "sign up" links Google to the guest.
- [x] "Account already exists" errors show a clear Arabic message.
- [x] A daily job deletes guest accounts unused for 30 days (migration `202612060001`). Real accounts are never touched.

## Files
- `src/features/auth/AuthDialog.tsx`; `supabase/migrations/202612060001_delete_inactive_guests.sql` (run in the SQL editor; enable pg_cron first).

## Pieces
1. [x] Plan. 2. [x] Google fix. 3. [x] Cleanup migration. 4. [x] Docs.

## Validation
- Skipped at the user's request: lint, typecheck, tests and build.
- Manual: guest, sign in with Google using an existing account. SQL: run the preview query in the migration's last lines.

## Questions
- None. "Last login" for guests is not reliable (sign-in time is set once), so activity also uses sessions and challenge runs.
