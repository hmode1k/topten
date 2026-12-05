-- Deletes guest (anonymous) accounts that have been unused for a number of days, once a day.
-- Their rows in the game tables go with them (all of those tables cascade from auth.users).
-- "Unused" = the latest of: created, last sign-in, last session refresh, last challenge run.
-- Real accounts (email or Google) are never touched.

create schema if not exists private;

create or replace function private.delete_inactive_guests(p_days integer default 30, p_batch integer default 1000)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  with stale as (
    select u.id
    from auth.users u
    where u.is_anonymous
      and greatest(
        u.created_at,
        coalesce(u.last_sign_in_at, u.created_at),
        coalesce((select max(s.updated_at) from auth.sessions s where s.user_id = u.id), u.created_at),
        coalesce((select max(r.started_at) from public.challenge_runs r where r.user_id = u.id), u.created_at)
      ) < now() - make_interval(days => p_days)
    order by u.created_at
    limit p_batch
  ),
  removed as (
    delete from auth.users where id in (select id from stale) returning 1
  )
  select count(*) into deleted_count from removed;
  return deleted_count;
end;
$$;

revoke all on function private.delete_inactive_guests(integer, integer) from public, anon, authenticated;

-- Run it every day at 03:17 UTC. Needs the pg_cron extension (Database, Extensions, pg_cron).
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-inactive-guests',
  '17 3 * * *',
  $$select private.delete_inactive_guests(30, 1000)$$
);

-- To see how many guests it would delete right now (changes nothing):
--   select count(*) from auth.users u
--   where u.is_anonymous
--     and greatest(u.created_at, coalesce(u.last_sign_in_at, u.created_at),
--       coalesce((select max(s.updated_at) from auth.sessions s where s.user_id = u.id), u.created_at),
--       coalesce((select max(r.started_at) from public.challenge_runs r where r.user_id = u.id), u.created_at)
--     ) < now() - interval '30 days';
