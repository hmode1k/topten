create table if not exists public.player_hearts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance smallint not null default 3 check (balance between 0 and 3),
  first_heart_lost_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.heart_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid references public.challenge_runs(id) on delete set null,
  event_type text not null check (
    event_type in ('run_start', 'run_win_refund', 'run_loss', 'run_abandoned', 'timer_refill', 'ad_reward')
  ),
  amount smallint not null,
  created_at timestamptz not null default clock_timestamp()
);

alter table public.player_hearts enable row level security;
alter table public.heart_events enable row level security;
revoke all on public.player_hearts from anon, authenticated;
revoke all on public.heart_events from anon, authenticated;
grant select on public.player_hearts to authenticated;
grant select on public.heart_events to authenticated;

drop policy if exists "Players can read their own hearts" on public.player_hearts;
create policy "Players can read their own hearts"
  on public.player_hearts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Players can read their own heart events" on public.heart_events;
create policy "Players can read their own heart events"
  on public.heart_events for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.challenge_runs
  add column if not exists heart_cost_applied boolean not null default false;
alter table public.challenge_runs
  add column if not exists heart_debit_active boolean not null default false;

create or replace function private.refill_player_hearts(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_balance smallint;
  loss_time timestamptz;
begin
  insert into public.player_hearts (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select balance, first_heart_lost_at
  into current_balance, loss_time
  from public.player_hearts
  where user_id = p_user_id
  for update;

  if loss_time is not null
    and loss_time <= clock_timestamp() - interval '12 hours' then
    update public.player_hearts
    set balance = 3,
        first_heart_lost_at = null,
        updated_at = clock_timestamp()
    where user_id = p_user_id;

    update public.challenge_runs
    set heart_debit_active = false
    where user_id = p_user_id
      and status = 'in_progress'
      and heart_cost_applied;

    insert into public.heart_events (user_id, event_type, amount)
    values (p_user_id, 'timer_refill', 3 - current_balance);
  end if;
end;
$$;
revoke all on function private.refill_player_hearts(uuid) from public, anon, authenticated;

create or replace function private.record_run_heart_loss(
  p_user_id uuid,
  p_run_id uuid,
  p_event_type text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cost_applied boolean;
  debit_active boolean;
begin
  select heart_cost_applied, heart_debit_active
  into cost_applied, debit_active
  from public.challenge_runs
  where id = p_run_id and user_id = p_user_id;

  if not found or not cost_applied then
    return;
  end if;

  if debit_active then
    update public.player_hearts
    set first_heart_lost_at = coalesce(first_heart_lost_at, clock_timestamp()),
        updated_at = clock_timestamp()
    where user_id = p_user_id;
    insert into public.heart_events (user_id, run_id, event_type, amount)
    values (p_user_id, p_run_id, p_event_type, 0);
  else
    update public.player_hearts
    set balance = greatest(balance - 1, 0),
        first_heart_lost_at = coalesce(first_heart_lost_at, clock_timestamp()),
        updated_at = clock_timestamp()
    where user_id = p_user_id;
    insert into public.heart_events (user_id, run_id, event_type, amount)
    values (p_user_id, p_run_id, p_event_type, -1);
  end if;
end;
$$;
revoke all on function private.record_run_heart_loss(uuid, uuid, text) from public, anon, authenticated;

create or replace function private.abandon_open_challenge_runs(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  open_run record;
begin
  for open_run in
    update public.challenge_runs
    set status = 'abandoned',
        finished_at = clock_timestamp()
    where user_id = p_user_id and status = 'in_progress'
    returning id, challenge_id
  loop
    update public.challenge_progress
    set losses = losses + 1,
        last_result = 'lost',
        updated_at = clock_timestamp()
    where user_id = p_user_id and challenge_id = open_run.challenge_id;

    perform private.record_run_heart_loss(p_user_id, open_run.id, 'run_abandoned');
  end loop;
end;
$$;
revoke all on function private.abandon_open_challenge_runs(uuid) from public, anon, authenticated;

create or replace function public.start_challenge_run(
  p_challenge_id text,
  p_client_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  run_id uuid;
  current_balance smallint;
begin
  if current_user_id is null then
    raise exception 'Sign in is required to start a challenge.';
  end if;

  select id into run_id
  from public.challenge_runs
  where user_id = current_user_id and client_request_id = p_client_request_id;
  if found then return run_id; end if;

  if not exists (
    select 1 from public.challenges c
    where c.id = p_challenge_id
      and c.is_published
      and (select count(*) from private.challenge_answers a where a.challenge_id = c.id) = 10
  ) then
    raise exception 'Challenge is not available to play.';
  end if;

  insert into public.player_hearts (user_id)
  values (current_user_id)
  on conflict (user_id) do nothing;

  perform private.refill_player_hearts(current_user_id);
  perform private.abandon_open_challenge_runs(current_user_id);

  select balance into current_balance
  from public.player_hearts
  where user_id = current_user_id
  for update;

  if current_balance <= 0 then
    return null;
  end if;

  update public.player_hearts
  set balance = balance - 1,
      updated_at = clock_timestamp()
  where user_id = current_user_id;

  insert into public.challenge_progress (user_id, challenge_id)
  values (current_user_id, p_challenge_id)
  on conflict (user_id, challenge_id) do nothing;

  update public.challenge_progress
  set games_played = games_played + case when has_won then 0 else 1 end,
      updated_at = clock_timestamp()
  where user_id = current_user_id and challenge_id = p_challenge_id;

  insert into public.challenge_runs (
    user_id, challenge_id, client_request_id, heart_cost_applied, heart_debit_active
  )
  values (current_user_id, p_challenge_id, p_client_request_id, true, true)
  returning id into run_id;

  insert into public.heart_events (user_id, run_id, event_type, amount)
  values (current_user_id, run_id, 'run_start', -1);

  return run_id;
end;
$$;

revoke all on function public.start_challenge_run(text, uuid) from public, anon;
grant execute on function public.start_challenge_run(text, uuid) to authenticated;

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
begin
  if current_user_id is null then
    raise exception 'Sign in is required to submit a guess.';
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
  if normalized_input = '' then
    return jsonb_build_object('correct', false, 'strikes', v_current_strikes, 'won', false, 'lost', false);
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

  if match_count = 1 then
    if matched_slot = any(v_current_found_slots) then
      return jsonb_build_object(
        'correct', true, 'duplicate', true, 'slot', matched_slot, 'answer', matched_answer,
        'strikes', v_current_strikes, 'won', false, 'lost', false
      );
    end if;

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

create or replace function public.abandon_challenge_run(p_run_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_challenge_id text;
begin
  if current_user_id is null then raise exception 'Sign in is required.'; end if;

  perform private.refill_player_hearts(current_user_id);

  update public.challenge_runs
  set status = 'abandoned', finished_at = clock_timestamp()
  where id = p_run_id and user_id = current_user_id and status = 'in_progress'
  returning challenge_id into current_challenge_id;

  if not found then return false; end if;

  update public.challenge_progress
  set losses = losses + 1, last_result = 'lost', updated_at = clock_timestamp()
  where user_id = current_user_id and challenge_id = current_challenge_id;

  perform private.record_run_heart_loss(current_user_id, p_run_id, 'run_abandoned');
  return true;
end;
$$;
revoke all on function public.abandon_challenge_run(uuid) from public, anon;
grant execute on function public.abandon_challenge_run(uuid) to authenticated;

create or replace function public.get_player_hearts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_hearts smallint;
  loss_time timestamptz;
begin
  if current_user_id is null then raise exception 'Sign in is required.'; end if;

  insert into public.player_hearts (user_id)
  values (current_user_id)
  on conflict (user_id) do nothing;

  perform private.refill_player_hearts(current_user_id);
  perform private.abandon_open_challenge_runs(current_user_id);

  select balance, first_heart_lost_at
  into current_hearts, loss_time
  from public.player_hearts
  where user_id = current_user_id;

  return jsonb_build_object(
    'hearts', current_hearts,
    'first_heart_lost_at', loss_time
  );
end;
$$;
revoke all on function public.get_player_hearts() from public, anon;
grant execute on function public.get_player_hearts() to authenticated;

