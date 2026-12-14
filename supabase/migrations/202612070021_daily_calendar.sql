-- Daily calendar: the roadmap on the profile now shows 7 days back, today and 6 days ahead (14 cells), each day
-- carries the title of that day's daily challenge (only for today and past days, never a future one), and a new
-- function returns any date range for the calendar window (own profile, or a public one by its number).
-- Supersedes 202612070020 (it contains the same "played on its own day" rule). Running 0020 first is harmless.

create or replace function private.daily_days_for(p_user uuid, p_from date, p_to date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', g.d, 'wins', coalesce(x.wins, 0), 'losses', coalesce(x.losses, 0), 'title', t.title
         ) order by g.d), '[]'::jsonb)
  from generate_series(p_from, p_to, interval '1 day') as gs(d_ts)
  cross join lateral (select gs.d_ts::date as d) g
  left join (
    -- A cell is the daily challenge OF THAT DAY, played on that day (Damascus time).
    select dc.daily_date as d,
           count(*) filter (where r.status = 'won') as wins,
           count(*) filter (where r.status in ('lost', 'abandoned')) as losses
    from public.challenge_runs r
    join public.challenges dc on dc.id = r.challenge_id and dc.daily_date is not null
    where r.user_id = p_user and r.status <> 'in_progress' and r.finished_at is not null
      and dc.daily_date between p_from and p_to
      and (timezone('Asia/Damascus', r.started_at))::date = dc.daily_date
    group by 1
  ) x on x.d = g.d
  left join lateral (
    select dc.title from public.challenges dc
    where dc.daily_date = g.d and dc.is_published and g.d <= private.damascus_today()
    limit 1
  ) t on true;
$$;
revoke all on function private.daily_days_for(uuid, date, date) from public, anon, authenticated;

create or replace function public.get_profile_overview(p_days integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  today date := private.damascus_today();
  days_count integer := least(greatest(coalesce(p_days, 14), 1), 60);
  win_day date;
  previous_day date;
  run_length integer := 0;
  best_streak integer := 0;
  current_streak integer := 0;
  first_play date;
  active_days integer;
  fastest integer;
  total_solved integer;
  total_challenges integer;
  day_list jsonb;
  -- The roadmap shows the past days, today and the coming days (for 14: 7 before, today, 6 after).
  past_days integer := days_count / 2;
  future_days integer := days_count - (days_count / 2) - 1;
  category_list jsonb;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  -- Streaks: consecutive days that have at least one won run.
  for win_day in
    select distinct (timezone('Asia/Damascus', r.finished_at))::date as d
    from public.challenge_runs r
    where r.user_id = current_user_id and r.status = 'won' and r.finished_at is not null
    order by d
  loop
    if previous_day is not null and win_day = previous_day + 1 then
      run_length := run_length + 1;
    else
      run_length := 1;
    end if;
    best_streak := greatest(best_streak, run_length);
    previous_day := win_day;
  end loop;
  -- The streak is still alive if the last win was today or yesterday.
  if previous_day is not null and previous_day >= today - 1 then
    current_streak := run_length;
  end if;

  select (timezone('Asia/Damascus', min(r.started_at)))::date,
         count(distinct (timezone('Asia/Damascus', r.finished_at))::date)
  into first_play, active_days
  from public.challenge_runs r
  where r.user_id = current_user_id and r.status <> 'in_progress';

  select min(floor(extract(epoch from (r.finished_at - r.started_at))))::integer
  into fastest
  from public.challenge_runs r
  where r.user_id = current_user_id and r.status = 'won' and r.finished_at is not null;

  day_list := private.daily_days_for(current_user_id, today - past_days, today + future_days);

  -- Progress per category: regular (not daily) published challenges only.
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'solved', t.solved, 'total', t.total) order by t.sort_order), '[]'::jsonb),
         coalesce(sum(t.solved), 0)::integer,
         coalesce(sum(t.total), 0)::integer
  into category_list, total_solved, total_challenges
  from (
    select c.id, c.name, c.sort_order,
           count(ch.id) as total,
           count(ch.id) filter (where p.has_won) as solved
    from public.categories c
    join public.challenges ch on ch.category_id = c.id and ch.is_published and ch.daily_date is null
    left join public.challenge_progress p on p.challenge_id = ch.id and p.user_id = current_user_id
    where c.is_published and c.id <> 'daily'
    group by c.id, c.name, c.sort_order
  ) t;

  return jsonb_build_object(
    'today', today,
    'current_streak', current_streak,
    'best_streak', best_streak,
    'first_play_date', first_play,
    'active_days', coalesce(active_days, 0),
    'fastest_win_seconds', fastest,
    'total_solved', total_solved,
    'total_challenges', total_challenges,
    'days', day_list,
    'categories', category_list
  );
end;
$$;

revoke all on function public.get_profile_overview(integer) from public, anon;
grant execute on function public.get_profile_overview(integer) to authenticated;

create or replace function private.profile_overview_for(p_user_id uuid, p_days integer default 14)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  today date := private.damascus_today();
  days_count integer := least(greatest(coalesce(p_days, 14), 1), 60);
  win_day date;
  previous_day date;
  run_length integer := 0;
  best_streak integer := 0;
  current_streak integer := 0;
  first_play date;
  active_days integer;
  fastest integer;
  total_solved integer;
  total_challenges integer;
  day_list jsonb;
  -- The roadmap shows the past days, today and the coming days (for 14: 7 before, today, 6 after).
  past_days integer := days_count / 2;
  future_days integer := days_count - (days_count / 2) - 1;
  category_list jsonb;
begin
  for win_day in
    select distinct (timezone('Asia/Damascus', r.finished_at))::date as d
    from public.challenge_runs r
    where r.user_id = p_user_id and r.status = 'won' and r.finished_at is not null
    order by d
  loop
    if previous_day is not null and win_day = previous_day + 1 then
      run_length := run_length + 1;
    else
      run_length := 1;
    end if;
    best_streak := greatest(best_streak, run_length);
    previous_day := win_day;
  end loop;
  if previous_day is not null and previous_day >= today - 1 then
    current_streak := run_length;
  end if;

  select (timezone('Asia/Damascus', min(r.started_at)))::date,
         count(distinct (timezone('Asia/Damascus', r.finished_at))::date)
  into first_play, active_days
  from public.challenge_runs r
  where r.user_id = p_user_id and r.status <> 'in_progress';

  select min(floor(extract(epoch from (r.finished_at - r.started_at))))::integer
  into fastest
  from public.challenge_runs r
  where r.user_id = p_user_id and r.status = 'won' and r.finished_at is not null;

  day_list := private.daily_days_for(p_user_id, today - past_days, today + future_days);

  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'solved', t.solved, 'total', t.total) order by t.sort_order), '[]'::jsonb),
         coalesce(sum(t.solved), 0)::integer,
         coalesce(sum(t.total), 0)::integer
  into category_list, total_solved, total_challenges
  from (
    select c.id, c.name, c.sort_order,
           count(ch.id) as total,
           count(ch.id) filter (where p.has_won) as solved
    from public.categories c
    join public.challenges ch on ch.category_id = c.id and ch.is_published and ch.daily_date is null
    left join public.challenge_progress p on p.challenge_id = ch.id and p.user_id = p_user_id
    where c.is_published and c.id <> 'daily'
    group by c.id, c.name, c.sort_order
  ) t;

  return jsonb_build_object(
    'today', today,
    'current_streak', current_streak,
    'best_streak', best_streak,
    'first_play_date', first_play,
    'active_days', coalesce(active_days, 0),
    'fastest_win_seconds', fastest,
    'total_solved', total_solved,
    'total_challenges', total_challenges,
    'days', day_list,
    'categories', category_list
  );
end;
$$;

revoke all on function private.profile_overview_for(uuid, integer) from public, anon, authenticated;

-- The calendar window: days from p_from to p_to (at most 62) for the caller, or for the public player p_public_id.
create or replace function public.get_daily_calendar(p_from date, p_to date, p_public_id bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target uuid;
  first_play date;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 62 then
    raise exception 'Invalid date range.';
  end if;

  if p_public_id is null then
    target := current_user_id;
  else
    select p.user_id into target from public.player_public_ids p where p.public_id = p_public_id;
    if target is null then return null; end if;
    -- Guests, banned players and admins have no public profile.
    perform 1 from auth.users u
    where u.id = target
      and not coalesce(u.is_anonymous, false)
      and not (u.banned_until is not null and u.banned_until > now())
      and not exists (select 1 from private.admins ad where ad.user_id = u.id);
    if not found then return null; end if;
  end if;

  select (timezone('Asia/Damascus', min(r.started_at)))::date into first_play
  from public.challenge_runs r
  where r.user_id = target and r.status <> 'in_progress';

  return jsonb_build_object(
    'today', private.damascus_today(),
    'first_play_date', first_play,
    'days', private.daily_days_for(target, p_from, p_to)
  );
end;
$$;

revoke all on function public.get_daily_calendar(date, date, bigint) from public, anon;
grant execute on function public.get_daily_calendar(date, date, bigint) to authenticated;
