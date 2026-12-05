-- Limit the guesses that cost nothing.
-- A guess that is empty after cleaning, or that repeats an answer already found, never costs a strike.
-- Normal guessing stays unlimited and unslowed; these two kinds are free only 10 times per run.
-- After that each one counts as a wrong guess, so sending them endlessly ends the run.
--
-- Same check_challenge_guess as in 202611300005, with the allowance added (marked "free guess allowance").

alter table public.challenge_runs
  add column if not exists wasted_guesses smallint not null default 0;

create or replace function public.check_challenge_guess(p_run_id uuid, p_guess text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  v_challenge_id text;
  v_run_status text;
  v_current_found_slots smallint[];
  v_current_strikes smallint;
  normalized_input text;
  match_count integer;
  matched_slot smallint;
  matched_answer text;
  v_next_strikes smallint;
  v_next_found_slots smallint[];
  v_run_won boolean;
  v_run_lost boolean;
  v_heart_cost_applied boolean;
  v_heart_debit_active boolean;
  old_balance smallint;
  new_balance smallint;
  v_wasted_guesses smallint;
begin
  if current_user_id is null then
    raise exception 'Sign in is required to submit a guess.';
  end if;

  -- Reject oversized guesses before doing any database work. The app input allows 80 characters.
  if char_length(p_guess) > 80 then
    raise exception 'Guess is too long.';
  end if;

  perform private.refill_player_hearts(current_user_id);

  select r.challenge_id, r.status, r.found_slots, r.strike_count,
         r.heart_cost_applied, r.heart_debit_active
  into v_challenge_id, v_run_status, v_current_found_slots, v_current_strikes,
       v_heart_cost_applied, v_heart_debit_active
  from public.challenge_runs r
  where r.id = p_run_id and r.user_id = current_user_id
  for update;

  if not found then raise exception 'Challenge run was not found.'; end if;
  if v_run_status <> 'in_progress' then raise exception 'This challenge run has ended.'; end if;

  normalized_input := private.normalize_guess(p_guess);

  -- Free guess allowance: an empty guess is free up to 10 times per run, then it counts as a wrong guess.
  if normalized_input = '' then
    update public.challenge_runs
    set wasted_guesses = least(wasted_guesses + 1, 100)
    where id = p_run_id
    returning wasted_guesses into v_wasted_guesses;

    if v_wasted_guesses <= 10 then
      return jsonb_build_object('correct', false, 'strikes', v_current_strikes, 'won', false, 'lost', false);
    end if;
  end if;

  select count(*), min(a.slot), min(a.answer_label)
  into match_count, matched_slot, matched_answer
  from private.challenge_answers a
  where a.challenge_id = v_challenge_id
    and exists (
      select 1 from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
      where private.normalize_guess(candidate.value) = normalized_input
    );

  if match_count = 0 and char_length(normalized_input) >= 6 then
    select count(*), min(a.slot), min(a.answer_label)
    into match_count, matched_slot, matched_answer
    from private.challenge_answers a
    where a.challenge_id = v_challenge_id
      and exists (
        select 1 from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
        where char_length(private.normalize_guess(candidate.value)) >= 6
          and private.is_one_edit_away(normalized_input, private.normalize_guess(candidate.value))
      );
  end if;

  -- An empty guess past the allowance never matches an answer; it is counted as a wrong guess below.
  if normalized_input = '' then match_count := 0; end if;

  -- Free guess allowance: repeating an answer that was already found is free up to 10 times per run
  -- (shared with the empty guesses above), then it counts as a wrong guess.
  if match_count = 1 and matched_slot = any(v_current_found_slots) then
    update public.challenge_runs
    set wasted_guesses = least(wasted_guesses + 1, 100)
    where id = p_run_id
    returning wasted_guesses into v_wasted_guesses;

    if v_wasted_guesses <= 10 then
      return jsonb_build_object(
        'correct', true, 'duplicate', true, 'slot', matched_slot, 'answer', matched_answer,
        'strikes', v_current_strikes, 'won', false, 'lost', false
      );
    end if;
    match_count := 0;
  end if;

  if match_count = 1 then
    v_next_found_slots := array_append(v_current_found_slots, matched_slot);
    v_run_won := cardinality(v_next_found_slots) = 10;

    update public.challenge_runs
    set found_slots = v_next_found_slots,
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
      'correct', true, 'slot', matched_slot, 'answer', matched_answer,
      'strikes', v_current_strikes, 'won', v_run_won, 'lost', false
    );
  end if;

  v_next_strikes := v_current_strikes + 1;
  v_run_lost := v_next_strikes >= 5;

  update public.challenge_runs
  set strike_count = v_next_strikes,
      status = case when v_run_lost then 'lost' else 'in_progress' end,
      finished_at = case when v_run_lost then clock_timestamp() else null end
  where id = p_run_id;

  if v_run_lost then
    update public.challenge_progress
    set losses = losses + 1, last_result = 'lost', updated_at = clock_timestamp()
    where user_id = current_user_id and challenge_id = v_challenge_id;
    perform private.record_run_heart_loss(current_user_id, p_run_id, 'run_loss');
  end if;

  return jsonb_build_object(
    'correct', false, 'strikes', v_next_strikes, 'won', false, 'lost', v_run_lost
  );
end;
$$;

revoke all on function public.check_challenge_guess(uuid, text) from public, anon;
grant execute on function public.check_challenge_guess(uuid, text) to authenticated;
