-- Hint: reveals one random answer that has not been found yet in the current run.
-- The server picks the answer (answers never reach the app before they are found), so a hint cannot be faked.
-- For now hints are UNLIMITED (testing). Later: require an ad per hint and cap them at about 3 per run;
-- hints_used is already counted per run, and the place to add that check is marked below.
-- A revealed answer counts as found, so revealing the last ones can win the run (same win handling as a guess).

alter table public.challenge_runs
  add column if not exists hints_used smallint not null default 0;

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

  select r.challenge_id, r.status, coalesce(r.found_slots, '{}'::smallint[]), r.strike_count, r.hints_used,
         r.heart_cost_applied, r.heart_debit_active
  into v_challenge_id, v_run_status, v_found_slots, v_strikes, v_hints,
       v_heart_cost_applied, v_heart_debit_active
  from public.challenge_runs r
  where r.id = p_run_id and r.user_id = current_user_id
  for update;

  if not found then raise exception 'Challenge run was not found.'; end if;
  if v_run_status <> 'in_progress' then raise exception 'This challenge run has ended.'; end if;

  -- LATER: here, check the hint limit (for example v_hints >= 3) and that a rewarded ad was watched for this hint.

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
      hints_used = least(hints_used + 1, 100),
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
    'strikes', v_strikes, 'won', v_run_won, 'lost', false, 'hint', true
  );
end;
$$;

revoke all on function public.reveal_hint(uuid) from public, anon;
grant execute on function public.reveal_hint(uuid) to authenticated;
