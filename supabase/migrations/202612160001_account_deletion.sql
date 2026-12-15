-- Self-service account deletion with a 7 day grace period.
-- 1. The player types their password in settings; request_account_deletion checks it ON THE SERVER and
--    records the request. (Accounts without a password, like Google-only ones, type the word «حذف» instead.)
-- 2. For 7 days the player can cancel (cancel_account_deletion) from settings.
-- 3. A daily job (pg_cron) deletes the accounts whose time came. Everything the player has (runs, hearts,
--    suggestions, votes, avatar, profile, reports) goes with the account.
-- Guests cannot use this (they have no password; unused guests are already removed by the daily guest cleanup).
-- Admin accounts cannot be deleted this way.
-- Run once in the Supabase SQL editor.

create schema if not exists private;

create table if not exists private.account_deletions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  delete_at timestamptz not null
);
alter table private.account_deletions enable row level security;
revoke all on private.account_deletions from public, anon, authenticated;

-- Wrong-password counter, so a stolen session cannot guess the password through this function.
create table if not exists private.deletion_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  failed_count integer not null default 0,
  last_failed_at timestamptz not null default now()
);
alter table private.deletion_attempts enable row level security;
revoke all on private.deletion_attempts from public, anon, authenticated;

-- Returns {"delete_at": <time or null>, "needs_password": <true when the account has a password>}.
create or replace function public.get_account_deletion()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  v_delete_at timestamptz;
  v_has_password boolean;
begin
  if current_user_id is null then return null; end if;
  select d.delete_at into v_delete_at from private.account_deletions d where d.user_id = current_user_id;
  select coalesce(u.encrypted_password, '') <> '' into v_has_password from auth.users u where u.id = current_user_id;
  return jsonb_build_object('delete_at', v_delete_at, 'needs_password', coalesce(v_has_password, false));
end;
$$;

-- Records the deletion request after checking the password. Returns {"delete_at": ...} on success, or
-- {"error": "wrong_password"} / {"error": "too_many_attempts"} (returned, not raised, so the counter is kept).
create or replace function public.request_account_deletion(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  v_encrypted text;
  v_anonymous boolean;
  v_existing timestamptz;
  v_failed integer;
  v_last timestamptz;
  v_ok boolean;
  v_delete_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;
  if private.is_admin() then
    raise exception 'Admin accounts cannot be deleted here.';
  end if;

  select u.encrypted_password, coalesce(u.is_anonymous, false)
  into v_encrypted, v_anonymous
  from auth.users u where u.id = current_user_id;
  if not found then raise exception 'Sign in is required.'; end if;
  if v_anonymous then
    raise exception 'Guests cannot delete their account.';
  end if;

  -- Already requested: keep the original time.
  select d.delete_at into v_existing from private.account_deletions d where d.user_id = current_user_id;
  if v_existing is not null then
    return jsonb_build_object('delete_at', v_existing);
  end if;

  -- At most 5 wrong tries per 15 minutes.
  select a.failed_count, a.last_failed_at into v_failed, v_last
  from private.deletion_attempts a where a.user_id = current_user_id;
  if found and v_failed >= 5 and v_last > now() - interval '15 minutes' then
    return jsonb_build_object('error', 'too_many_attempts');
  end if;

  if char_length(coalesce(p_password, '')) > 200 then
    v_ok := false;
  elsif coalesce(v_encrypted, '') <> '' then
    v_ok := v_encrypted = extensions.crypt(coalesce(p_password, ''), v_encrypted);
  else
    v_ok := p_password = 'حذف';
  end if;

  if not v_ok then
    insert into private.deletion_attempts (user_id, failed_count, last_failed_at)
    values (current_user_id, 1, now())
    on conflict (user_id) do update
    set failed_count = case
          when private.deletion_attempts.last_failed_at > now() - interval '15 minutes'
          then private.deletion_attempts.failed_count + 1
          else 1
        end,
        last_failed_at = now();
    return jsonb_build_object('error', 'wrong_password');
  end if;

  delete from private.deletion_attempts where user_id = current_user_id;
  v_delete_at := now() + interval '7 days';
  insert into private.account_deletions (user_id, delete_at) values (current_user_id, v_delete_at);
  return jsonb_build_object('delete_at', v_delete_at);
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required.';
  end if;
  delete from private.account_deletions where user_id = auth.uid();
end;
$$;

revoke all on function public.get_account_deletion() from public, anon;
revoke all on function public.request_account_deletion(text) from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.get_account_deletion() to authenticated;
grant execute on function public.request_account_deletion(text) to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- Deletes the accounts whose grace period ended. The account delete cascades to every player table.
create or replace function private.purge_deleted_accounts(p_batch integer default 100)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  for v_id in
    select d.user_id from private.account_deletions d
    where d.delete_at <= now()
    order by d.delete_at
    limit p_batch
  loop
    -- Never delete an admin through this path.
    if exists (select 1 from private.admins a where a.user_id = v_id) then
      delete from private.account_deletions where user_id = v_id;
      continue;
    end if;

    -- Challenges that were approved from this player's suggestions no longer show their name.
    update public.challenges set suggested_by = null
    where suggested_by in (
      select s.author_name from public.suggestions s where s.author_id = v_id and s.author_name is not null
    );

    -- Reports keep no link to the account (set null), so remove them explicitly.
    delete from public.reports where user_id = v_id;

    -- Screenshot records. Supabase may refuse direct deletes in storage tables; if so the files stay in the
    -- bucket (only admins can see them) and can be removed by hand in Storage. This never blocks the purge.
    begin
      delete from storage.objects
      where bucket_id = 'report-screenshots' and (storage.foldername(name))[1] = v_id::text;
    exception when others then
      null;
    end;

    delete from auth.users where id = v_id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function private.purge_deleted_accounts(integer) from public, anon, authenticated;

-- Every day at 03:37 UTC. Needs pg_cron (already enabled for the guest cleanup).
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'purge-deleted-accounts',
  '37 3 * * *',
  $$select private.purge_deleted_accounts(100)$$
);

-- To test without waiting 7 days (replace the id with the test account's id; the account is deleted at once):
--   update private.account_deletions set delete_at = now() where user_id = '...';
--   select private.purge_deleted_accounts();
