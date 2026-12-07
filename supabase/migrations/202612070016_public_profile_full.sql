-- Public profile with everything the player's own profile shows (streaks, last 14 daily results, last games,
-- stats, progress per category). Three helper functions in the private schema compute the data for ANY player id;
-- get_public_profile (the only one the app can call) uses them for the player behind a public number.
-- Replaces get_public_profile from 202612070015. No email and no account id are returned.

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
    select (timezone('Asia/Damascus', r.finished_at))::date as d,
           count(*) filter (where r.status = 'won') as wins,
           count(*) filter (where r.status in ('lost', 'abandoned')) as losses
    from public.challenge_runs r
    join public.challenges dc on dc.id = r.challenge_id and dc.daily_date is not null
    where r.user_id = p_user_id and r.status <> 'in_progress' and r.finished_at is not null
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

create or replace function private.recent_games_for(p_user_id uuid, p_limit integer default 3)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(g.item order by g.finished_at desc)
    from (
      select r.finished_at,
             jsonb_build_object(
               'title', ch.title,
               'category_name', case when ch.category_id = 'daily' then 'التحدي اليومي' else c.name end,
               'status', case when r.status = 'won' then 'won' else 'lost' end,
               'found', coalesce(cardinality(r.found_slots), 0),
               'date', (timezone('Asia/Damascus', r.finished_at))::date
             ) as item
      from public.challenge_runs r
      join public.challenges ch on ch.id = r.challenge_id
      join public.categories c on c.id = ch.category_id
      where r.user_id = p_user_id
        and r.status <> 'in_progress'
        and r.finished_at is not null
      order by r.finished_at desc
      limit least(greatest(coalesce(p_limit, 3), 1), 20)
    ) g
  ), '[]'::jsonb);
$$;

create or replace function private.win_streaks_for(p_user_id uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  game record;
  running integer := 0;
  best integer := 0;
begin
  for game in
    select r.status
    from public.challenge_runs r
    where r.user_id = p_user_id
      and r.status <> 'in_progress'
      and r.finished_at is not null
      and not exists (
        select 1 from public.challenge_runs w
        where w.user_id = r.user_id and w.challenge_id = r.challenge_id
          and w.status = 'won' and w.finished_at < r.finished_at
      )
    order by r.finished_at, r.id
  loop
    if game.status = 'won' then
      running := running + 1;
      best := greatest(best, running);
    else
      running := 0;
    end if;
  end loop;

  return jsonb_build_object('current', running, 'best', best);
end;
$$;

revoke all on function private.profile_overview_for(uuid, integer) from public, anon, authenticated;
revoke all on function private.recent_games_for(uuid, integer) from public, anon, authenticated;
revoke all on function private.win_streaks_for(uuid) from public, anon, authenticated;

create or replace function public.get_public_profile(p_public_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target uuid;
  profile_name text;
  joined timestamptz;
  default_avatar text;
  avatar text;
  played integer;
  won integer;
  lost integer;
  rank_all integer;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select p.user_id into target from public.player_public_ids p where p.public_id = p_public_id;
  if target is null then return null; end if;

  -- Guests, banned players and admins have no public profile.
  select coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), 'لاعب'), u.created_at
  into profile_name, joined
  from auth.users u
  where u.id = target
    and not coalesce(u.is_anonymous, false)
    and not (u.banned_until is not null and u.banned_until > now())
    and not exists (select 1 from private.admins ad where ad.user_id = u.id);
  if not found then return null; end if;

  select a.id into default_avatar from public.avatars a where a.is_default limit 1;
  select coalesce(pa.avatar_id, default_avatar) into avatar from (select 1) x
  left join public.player_avatars pa on pa.user_id = target;

  select coalesce(sum(cp.games_played), 0)::integer,
         count(*) filter (where cp.has_won)::integer,
         coalesce(sum(cp.losses), 0)::integer
  into played, won, lost
  from public.challenge_progress cp where cp.user_id = target;

  select ranked.rank into rank_all
  from (
    select s.user_id,
           row_number() over (order by s.score desc, s.reached_at asc, s.user_id) as rank
    from (
      select f.user_id, count(*)::integer as score, max(f.won_at) as reached_at
      from (
        select r.user_id, r.challenge_id, min(r.finished_at) as won_at
        from public.challenge_runs r
        where r.status = 'won' and r.finished_at is not null
        group by r.user_id, r.challenge_id
      ) f
      group by f.user_id
    ) s
    join auth.users u on u.id = s.user_id
    where not coalesce(u.is_anonymous, false)
      and not (u.banned_until is not null and u.banned_until > now())
      and not exists (select 1 from private.admins ad where ad.user_id = s.user_id)
  ) ranked
  where ranked.user_id = target;

  return jsonb_build_object(
    'public_id', p_public_id,
    'name', profile_name,
    'avatar_id', avatar,
    'joined_at', joined,
    'rank', rank_all,
    'stats', jsonb_build_object('played', coalesce(played, 0), 'won', coalesce(won, 0), 'lost', coalesce(lost, 0)),
    'win_streaks', private.win_streaks_for(target),
    'overview', private.profile_overview_for(target, 14),
    'recent_games', private.recent_games_for(target, 3)
  );
end;
$$;

revoke all on function public.get_public_profile(bigint) from public, anon;
grant execute on function public.get_public_profile(bigint) to authenticated;
