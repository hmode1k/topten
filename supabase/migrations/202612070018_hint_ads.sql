-- Hint ads: 1 free hint per run, then one extra hint for each rewarded ad watched, hard cap 3 per run.
-- hint_credits counts the ads accepted for a run. Both rules live on the server, so they cannot be skipped.
-- Run this once in the Supabase SQL editor (it replaces reveal_hint from 0017).

alter table public.challenge_runs
  add column if not exists hint_credits smallint not null default 0;

-- Accepts a finished ad (a session from start_ad_reward_session) as one extra hint for this run.
create or replace function public.claim_ad_hint(p_session_id uuid, p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  session_row public.rewarded_ad_sessions%rowtype;
  v_status text;
  v_hints smallint;
  v_credits smallint;
begin
  if uid is null then raise exception 'Sign in is required.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));

  select r.status, r.hints_used, r.hint_credits into v_status, v_hints, v_credits
  from public.challenge_runs r where r.id = p_run_id and r.user_id = uid for update;
  if not found then raise exception 'Challenge run was not found.'; end if;
  if v_status <> 'in_progress' then raise exception 'This challenge run has ended.'; end if;
  if v_credits >= 2 then raise exception 'Hint limit reached.'; end if;
  if v_hints < 1 + v_credits then raise exception 'You still have a hint available.'; end if;

  select * into session_row from public.rewarded_ad_sessions where id = p_session_id and user_id = uid for update;
  if not found or session_row.claimed_at is not null then raise exception 'Reward session is invalid or already used.'; end if;
  if session_row.started_at > clock_timestamp() - interval '5 seconds' then raise exception 'Ad watch time is too short.'; end if;
  if session_row.started_at < clock_timestamp() - interval '15 minutes' then raise exception 'Reward session expired.'; end if;

  update public.rewarded_ad_sessions set claimed_at = clock_timestamp() where id = p_session_id;
  update public.challenge_runs set hint_credits = hint_credits + 1 where id = p_run_id;
  return jsonb_build_object('hints_used', v_hints, 'hints_allowed', 2 + v_credits);
end;
$$;

revoke all on function public.claim_ad_hint(uuid, uuid) from public, anon;
grant execute on function public.claim_ad_hint(uuid, uuid) to authenticated;

create or replace function public.reveal_hint(p_run_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  v_challenge_id text;
  v_run_status text;
  v_found_slots smallint[];
  v_strikes smallint;
  v_hints smallint;
  v_credits smallint;
  v_heart_cost_applied boolean;
  v_heart_debit_active boolean;
  hint_slot smallint;
  hint_answer text;
  v_next_found_slots smallint[];
  v_run_won boolean;
  old_balance smallint;
  new_balance smallint;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select r.challenge_id, r.status, coalesce(r.found_slots, '{}'::smallint[]), r.strike_count, r.hints_used, r.hint_credits,
         r.heart_cost_applied, r.heart_debit_active
  into v_challenge_id, v_run_status, v_found_slots, v_strikes, v_hints, v_credits,
       v_heart_cost_applied, v_heart_debit_active
  from public.challenge_runs r
  where r.id = p_run_id and r.user_id = current_user_id
  for update;

  if not found then raise exception 'Challenge run was not found.'; end if;
  if v_run_status <> 'in_progress' then raise exception 'This challenge run has ended.'; end if;

  -- 1 free hint, plus one per rewarded ad watched for this run (at most 2), so 3 in total.
  if v_hints >= 1 + v_credits then
    raise exception 'Watch an ad to get another hint.';
  end if;

  select a.slot, a.answer_label
  into hint_slot, hint_answer
  from private.challenge_answers a
  where a.challenge_id = v_challenge_id
    and not (a.slot = any(v_found_slots))
  order by random()
  limit 1;

  if hint_slot is null then raise exception 'There is nothing left to reveal.'; end if;

  v_next_found_slots := array_append(v_found_slots, hint_slot);
  v_run_won := cardinality(v_next_found_slots) = 10;

  update public.challenge_runs
  set found_slots = v_next_found_slots,
      hints_used = hints_used + 1,
      status = case when v_run_won then 'won' else 'in_progress' end,
      finished_at = case when v_run_won then clock_timestamp() else null end
  where id = p_run_id;

  if v_run_won then
    update public.challenge_progress
    set wins = wins + 1, has_won = true, last_result = 'won', updated_at = clock_timestamp()
    where user_id = current_user_id and challenge_id = v_challenge_id;

    select balance into old_balance from public.player_hearts
    where user_id = current_user_id for update;

    if v_heart_cost_applied and v_heart_debit_active then
      update public.player_hearts
      set balance = least(3, balance + 1), updated_at = clock_timestamp()
      where user_id = current_user_id
      returning balance into new_balance;

      if new_balance > old_balance then
        insert into public.heart_events (user_id, run_id, event_type, amount)
        values (current_user_id, p_run_id, 'run_win_refund', new_balance - old_balance);
      end if;
      update public.challenge_runs set heart_debit_active = false where id = p_run_id;
    end if;
  end if;

  return jsonb_build_object(
    'correct', true, 'slot', hint_slot, 'answer', hint_answer,
    'strikes', v_strikes, 'won', v_run_won, 'lost', false, 'hint', true,
    'hints_used', v_hints + 1, 'hints_allowed', 1 + v_credits
  );
end;
$$;

revoke all on function public.reveal_hint(uuid) from public, anon;
grant execute on function public.reveal_hint(uuid) to authenticated;
