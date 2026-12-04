-- Daily challenges.
-- A daily challenge is a normal challenge that also has a date (daily_date). Everything else
-- (play screen, hearts, guessing, progress, "no stat changes after a win") is reused as it is.
-- The day changes at midnight Damascus time.

-- Today's date in Damascus. Used by the functions below; the read policy repeats the expression
-- because players cannot call functions in the private schema.
create or replace function private.damascus_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (timezone('Asia/Damascus', now()))::date;
$$;
revoke all on function private.damascus_today() from public, anon, authenticated;

alter table public.challenges add column if not exists daily_date date;

create unique index if not exists challenges_daily_date_idx
  on public.challenges (daily_date)
  where daily_date is not null;

insert into public.categories (id, name, sort_order, is_published)
values ('daily', 'التحديات اليومية', 100, true)
on conflict (id) do nothing;

-- A challenge with a date always belongs to the "daily" category, and nothing else does.
alter table public.challenges drop constraint if exists challenges_daily_category_check;
alter table public.challenges
  add constraint challenges_daily_category_check
  check ((category_id = 'daily') = (daily_date is not null));

-- Fills in the category and the list order from the date, so adding a daily needs only the date.
-- The order is negative so the newest day comes first (lists are sorted by sort_order ascending).
create or replace function private.set_daily_challenge_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.daily_date is not null then
    new.category_id := 'daily';
    new.sort_order := -(to_char(new.daily_date, 'YYYYMMDD')::integer);
  end if;
  return new;
end;
$$;

drop trigger if exists set_daily_challenge_fields on public.challenges;
create trigger set_daily_challenge_fields
  before insert or update of daily_date, category_id on public.challenges
  for each row execute function private.set_daily_challenge_fields();

-- Players see a daily in the list only after its day has passed (today's is opened from the
-- home button, and future ones stay hidden).
drop policy if exists "Players can read published challenges" on public.challenges;
create policy "Players can read published challenges"
  on public.challenges for select to authenticated
  using (
    is_published
    and (daily_date is null or daily_date < (timezone('Asia/Damascus', now()))::date)
  );

-- Today's challenge for the home button: the challenge (or null), the player's result
-- ('won', 'lost' or null if not played yet) and the seconds until the next one.
create or replace function public.get_today_challenge()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  today date := private.damascus_today();
  seconds_left integer;
  daily record;
  day_result text;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  seconds_left := ceil(extract(epoch from (
    timezone('Asia/Damascus', (today + 1)::timestamp) - now()
  )))::integer;

  select c.id, c.title, c.description, c.difficulty
  into daily
  from public.challenges c
  where c.daily_date = today and c.is_published;

  if not found then
    return jsonb_build_object('challenge', null, 'result', null, 'seconds_until_next', seconds_left);
  end if;

  select case
    when exists (
      select 1 from public.challenge_runs r
      where r.user_id = current_user_id and r.challenge_id = daily.id and r.status = 'won'
    ) then 'won'
    when exists (
      select 1 from public.challenge_runs r
      where r.user_id = current_user_id and r.challenge_id = daily.id
    ) then 'lost'
    else null
  end into day_result;

  return jsonb_build_object(
    'challenge', jsonb_build_object(
      'id', daily.id,
      'title', daily.title,
      'description', daily.description,
      'difficulty', daily.difficulty,
      'daily_date', today
    ),
    'result', day_result,
    'seconds_until_next', seconds_left
  );
end;
$$;

revoke all on function public.get_today_challenge() from public, anon;
grant execute on function public.get_today_challenge() to authenticated;

-- start_challenge_run is the same as before (202611300004) with two added checks:
-- a daily from a future day cannot be started, and today's daily can be started only once.
-- Older dailies follow the normal rules (replays allowed).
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
      and (c.daily_date is null or c.daily_date <= private.damascus_today())
      and (select count(*) from private.challenge_answers a where a.challenge_id = c.id) = 10
  ) then
    raise exception 'Challenge is not available to play.';
  end if;

  if exists (
    select 1 from public.challenges c
    where c.id = p_challenge_id and c.daily_date = private.damascus_today()
  ) and exists (
    select 1 from public.challenge_runs r
    where r.user_id = current_user_id and r.challenge_id = p_challenge_id
  ) then
    raise exception 'Today''s challenge can only be played once.';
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
