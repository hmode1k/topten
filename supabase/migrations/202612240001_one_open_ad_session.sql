-- Rewarded ads: one open session per player, and a daily cleanup of old sessions.
--
-- Before: every tap on a "watch an ad" button added a new row, and nothing limited or removed them, so one player
-- could create thousands of unused sessions. Now starting a session first deletes the player's own sessions that
-- were never claimed, so there is at most one open session per player. A real player only ever needs one: closing
-- an ad and tapping again just replaces the old session. (Two tabs or devices at the same time would replace each
-- other's session; the player taps again.) Claimed sessions are never touched here.
--
-- A daily job also removes sessions nobody claimed within an hour (a claim is only allowed during the first 15
-- minutes, so these can never be used) and claimed sessions older than 90 days (only kept as a short history).
-- Needs 202612030001_rewarded_ad_hearts.sql. Safe to run again.

create index if not exists rewarded_ad_sessions_user_idx on public.rewarded_ad_sessions (user_id);

create or replace function public.start_ad_reward_session()
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); session_id uuid;
begin
  if uid is null then raise exception 'Sign in is required.'; end if;
  -- Same per-player lock the claim functions take, so this cannot overlap with a claim in progress.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  delete from public.rewarded_ad_sessions where user_id = uid and claimed_at is null;
  insert into public.rewarded_ad_sessions(user_id) values(uid) returning id into session_id;
  return session_id;
end $$;
revoke all on function public.start_ad_reward_session() from public, anon;
grant execute on function public.start_ad_reward_session() to authenticated;

create or replace function private.cleanup_ad_sessions()
returns integer language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
  with gone as (
    delete from public.rewarded_ad_sessions
    where (claimed_at is null and created_at < clock_timestamp() - interval '1 hour')
       or (claimed_at is not null and claimed_at < clock_timestamp() - interval '90 days')
    returning 1
  )
  select count(*) into removed from gone;
  return removed;
end $$;
revoke all on function private.cleanup_ad_sessions() from public, anon, authenticated;

-- Every day at 03:47 UTC. Needs pg_cron (already enabled for the other cleanup jobs).
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'cleanup-ad-sessions',
  '47 3 * * *',
  $$select private.cleanup_ad_sessions()$$
);

-- To see what it would remove right now (changes nothing):
--   select count(*) filter (where claimed_at is null and created_at < now() - interval '1 hour') as unclaimed_old,
--          count(*) filter (where claimed_at < now() - interval '90 days') as claimed_old
--   from public.rewarded_ad_sessions;
