create table if not exists public.rewarded_ad_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default clock_timestamp(),
  claimed_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.rewarded_ad_sessions enable row level security;
revoke all on public.rewarded_ad_sessions from anon, authenticated;

create or replace function public.start_ad_reward_session()
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); session_id uuid;
begin
  if uid is null then raise exception 'Sign in is required.'; end if;
  insert into public.rewarded_ad_sessions(user_id) values(uid) returning id into session_id;
  return session_id;
end $$;
revoke all on function public.start_ad_reward_session() from public, anon;
grant execute on function public.start_ad_reward_session() to authenticated;

create or replace function public.claim_ad_heart(p_session_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); session_row public.rewarded_ad_sessions%rowtype; new_balance integer;
begin
  if uid is null then raise exception 'Sign in is required.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  select * into session_row from public.rewarded_ad_sessions where id=p_session_id and user_id=uid for update;
  if not found or session_row.claimed_at is not null then raise exception 'Reward session is invalid or already used.'; end if;
  if session_row.started_at > clock_timestamp() - interval '5 seconds' then raise exception 'Ad watch time is too short.'; end if;
  if session_row.started_at < clock_timestamp() - interval '15 minutes' then raise exception 'Reward session expired.'; end if;
  if exists(select 1 from public.heart_events where user_id=uid and event_type='ad_reward' and created_at >= date_trunc('day', clock_timestamp() at time zone 'UTC') at time zone 'UTC') then raise exception 'Daily ad reward limit reached.'; end if;
  insert into public.player_hearts(user_id) values(uid) on conflict(user_id) do nothing;
  perform private.refill_player_hearts(uid);
  update public.player_hearts set balance=least(3,balance+1),updated_at=clock_timestamp() where user_id=uid and balance<3 returning balance into new_balance;
  if new_balance is null then raise exception 'Hearts are already full.'; end if;
  update public.rewarded_ad_sessions set claimed_at=clock_timestamp() where id=p_session_id;
  insert into public.heart_events(user_id,event_type,amount) values(uid,'ad_reward',1);
  return new_balance;
end $$;
revoke all on function public.claim_ad_heart(uuid) from public, anon;
grant execute on function public.claim_ad_heart(uuid) to authenticated;
