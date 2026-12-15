# Account deletion (self-service, 7 day grace period)

## Rules agreed with the owner
- Delayed deletion with a grace period (7 days, one place to change: the interval in `request_account_deletion`).
- The button lives in settings, under log out. The player types their password.
- Everything the player made is deleted with the account (suggestions, votes, reports included).

## Pieces
- Migration `supabase/migrations/202612160001_account_deletion.sql`: private tables `account_deletions` and `deletion_attempts`; functions `get_account_deletion`, `request_account_deletion(p_password)`, `cancel_account_deletion`; `private.purge_deleted_accounts` and a daily pg_cron job (03:37 UTC).
- The password is verified on the server with `extensions.crypt` against `auth.users.encrypted_password`; 5 wrong tries per 15 minutes, then a lock. Accounts without a password (for example Google only) type the word «حذف».
- Guests cannot request deletion (no password; unused guests are already removed by the daily guest cleanup). Admins cannot be deleted this way.
- Purge: removes the player's reports, clears the player's name from challenges approved from their suggestions, tries to remove screenshot records, then deletes the auth user; every other player table cascades.
- Frontend: `src/features/account/` (`api.ts`, `DeleteAccountDialog.tsx`, `account.css`) and the settings modal (delete link, or a red notice with the date and a cancel button while a deletion is pending).

## Known limits
- Report screenshot FILES may stay in the storage bucket (Supabase can refuse direct deletes in storage tables). Only admins can see them; remove them by hand in Storage if needed.
- During the 7 days the account works normally and still appears on the leaderboard.

## Check
Run the migration. With a test email account: settings, حذف الحساب, wrong password shows an error, right password shows the date; settings now shows the red notice; cancel removes it. To test the purge: `update private.account_deletions set delete_at = now() where user_id = '<id>'; select private.purge_deleted_accounts();`.
