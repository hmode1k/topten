-- Hearts now come back one at a time: 1 heart every 2 hours (before: all 3 hearts, 12 hours after the first loss).
-- first_heart_lost_at now means "when the current 2-hour wait started": after each heart returns it moves forward by
-- 2 hours, and it is cleared when the hearts are full. Anyone who lost hearts earlier gets the hearts their waiting
-- time has already earned the next time their hearts are read.

create or replace function private.refill_player_hearts(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_balance smallint;
  loss_time timestamptz;
  gained integer;
  new_balance smallint;
begin
  insert into public.player_hearts (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select balance, first_heart_lost_at
  into current_balance, loss_time
  from public.player_hearts
  where user_id = p_user_id
  for update;

  if loss_time is null then
    return;
  end if;

  -- Full hearts never keep a waiting time.
  if current_balance >= 3 then
    update public.player_hearts
    set first_heart_lost_at = null, updated_at = clock_timestamp()
    where user_id = p_user_id;
    return;
  end if;

  gained := floor(extract(epoch from (clock_timestamp() - loss_time)) / 7200)::integer;
  if gained < 1 then
    return;
  end if;

  new_balance := least(3, current_balance + gained)::smallint;

  update public.player_hearts
  set balance = new_balance,
      first_heart_lost_at = case when new_balance >= 3 then null else loss_time + gained * interval '2 hours' end,
      updated_at = clock_timestamp()
  where user_id = p_user_id;

  -- Back to full: a run already open does not cost a heart again if it is lost.
  if new_balance >= 3 then
    update public.challenge_runs
    set heart_debit_active = false
    where user_id = p_user_id
      and status = 'in_progress'
      and heart_cost_applied;
  end if;

  insert into public.heart_events (user_id, event_type, amount)
  values (p_user_id, 'timer_refill', new_balance - current_balance);
end;
$$;
revoke all on function private.refill_player_hearts(uuid) from public, anon, authenticated;

-- Watching an ad gives 1 heart; when that makes the hearts full the waiting time is cleared.
create or replace function public.claim_ad_heart(p_session_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  session_row public.rewarded_ad_sessions%rowtype;
  new_balance integer;
begin
  if uid is null then raise exception 'Sign in is required.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  select * into session_row from public.rewarded_ad_sessions where id = p_session_id and user_id = uid for update;
  if not found or session_row.claimed_at is not null then raise exception 'Reward session is invalid or already used.'; end if;
  if session_row.started_at > clock_timestamp() - interval '5 seconds' then raise exception 'Ad watch time is too short.'; end if;
  if session_row.started_at < clock_timestamp() - interval '15 minutes' then raise exception 'Reward session expired.'; end if;
  insert into public.player_hearts(user_id) values(uid) on conflict(user_id) do nothing;
  perform private.refill_player_hearts(uid);
  update public.player_hearts
  set balance = least(3, balance + 1),
      first_heart_lost_at = case when balance + 1 >= 3 then null else first_heart_lost_at end,
      updated_at = clock_timestamp()
  where user_id = uid and balance < 3
  returning balance into new_balance;
  if new_balance is null then raise exception 'Hearts are already full.'; end if;
  update public.rewarded_ad_sessions set claimed_at = clock_timestamp() where id = p_session_id;
  insert into public.heart_events(user_id, event_type, amount) values(uid, 'ad_reward', 1);
  return new_balance;
end $$;
revoke all on function public.claim_ad_heart(uuid) from public, anon;
grant execute on function public.claim_ad_heart(uuid) to authenticated;
