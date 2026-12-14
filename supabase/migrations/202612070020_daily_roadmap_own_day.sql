-- The last-14-days daily roadmap counts a daily challenge only when it is played on its own day (Damascus time).
-- Before, any daily finished on a day (including an older daily played later) marked that day. Streaks are unchanged.
-- Replaces get_profile_overview (own profile) and private.profile_overview_for (public profiles).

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

  select coalesce(jsonb_agg(jsonb_build_object('date', g.d, 'wins', coalesce(x.wins, 0), 'losses', coalesce(x.losses, 0)) order by g.d), '[]'::jsonb)
  into day_list
  from generate_series(today - (days_count - 1), today, interval '1 day') as gs(d_ts)
  cross join lateral (select gs.d_ts::date as d) g
  left join (
    -- A cell is the daily challenge OF THAT DAY, played on that day (Damascus time). Playing an older daily later
    -- does not fill in today's cell or its own old cell.
    select dc.daily_date as d,
           count(*) filter (where r.status = 'won') as wins,
           count(*) filter (where r.status in ('lost', 'abandoned')) as losses
    from public.challenge_runs r
    join public.challenges dc on dc.id = r.challenge_id and dc.daily_date is not null
    where r.user_id = current_user_id and r.status <> 'in_progress' and r.finished_at is not null
      and (timezone('Asia/Damascus', r.started_at))::date = dc.daily_date
    group by 1
  ) x on x.d = g.d;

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

  select coalesce(jsonb_agg(jsonb_build_object('date', g.d, 'wins', coalesce(x.wins, 0), 'losses', coalesce(x.losses, 0)) order by g.d), '[]'::jsonb)
  into day_list
  from generate_series(today - (days_count - 1), today, interval '1 day') as gs(d_ts)
  cross join lateral (select gs.d_ts::date as d) g
  left join (
    -- A cell is the daily challenge OF THAT DAY, played on that day (Damascus time). Playing an older daily later
    -- does not fill in today's cell or its own old cell.
    select dc.daily_date as d,
           count(*) filter (where r.status = 'won') as wins,
           count(*) filter (where r.status in ('lost', 'abandoned')) as losses
    from public.challenge_runs r
    join public.challenges dc on dc.id = r.challenge_id and dc.daily_date is not null
    where r.user_id = p_user_id and r.status <> 'in_progress' and r.finished_at is not null
      and (timezone('Asia/Damascus', r.started_at))::date = dc.daily_date
    group by 1
  ) x on x.d = g.d;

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
