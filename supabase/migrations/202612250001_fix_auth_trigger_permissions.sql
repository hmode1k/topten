-- Fix: new guests (and every sign-up) failed with "permission denied for schema private".
-- The two triggers added in 202612240002_reserved_names.sql run with the rights of the user who creates the account,
-- which is Supabase's internal login service, and that service may not use the private schema. They now run with the
-- rights of their owner, like the other triggers on auth.users. Safe to run again.
alter function private.validate_new_user_name() security definer;
alter function private.protect_display_name() security definer;
