-- Public profiles: every player with an account gets a short public number (used in /user/<number> links)
-- so the real account id never leaves the server. Also puts the admin filter back on the leaderboard
-- (admins stay hidden) and adds the public number to each leaderboard row.

create table if not exists public.player_public_ids (
  user_id uuid primary key references auth.users(id) on delete cascade,
  public_id bigint generated always as identity unique
);
alter table public.player_public_ids enable row level security;
revoke all on public.player_public_ids from anon, authenticated;

-- Everyone who already has an account (not a guest) gets a number, oldest first.
insert into public.player_public_ids (user_id)
select u.id from auth.users u
where not coalesce(u.is_anonymous, false)
order by u.created_at
on conflict do nothing;

-- New accounts (and guests who sign up) get one automatically. This must never block a sign-up, so errors are swallowed.
create or replace function private.assign_public_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(new.is_anonymous, false) then
    begin
      insert into public.player_public_ids (user_id) values (new.id) on conflict do nothing;
    exception when others then
      null;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists assign_public_id_insert on auth.users;
create trigger assign_public_id_insert
  after insert on auth.users
  for each row execute function private.assign_public_id();

drop trigger if exists assign_public_id_update on auth.users;
create trigger assign_public_id_update
  after update of is_anonymous on auth.users
  for each row when (old.is_anonymous is distinct from new.is_anonymous)
  execute function private.assign_public_id();

-- Leaderboard: same as before (admins hidden again) plus public_id on each row.
create or replace function public.get_leaderboard(p_period text default 'all', p_limit integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  period_clean text := case when p_period = 'weekly' then 'weekly' else 'all' end;
  limit_clean integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  week_start timestamptz := date_trunc('week', timezone('Asia/Damascus', now())) at time zone 'Asia/Damascus';
  default_avatar text;
  result jsonb;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select a.id into default_avatar from public.avatars a where a.is_default limit 1;

  with first_wins as (
    select r.user_id, r.challenge_id, min(r.finished_at) as won_at
    from public.challenge_runs r
    where r.status = 'won' and r.finished_at is not null
    group by r.user_id, r.challenge_id
  ),
  scores as (
    select f.user_id, count(*)::integer as score, max(f.won_at) as reached_at
    from first_wins f
    where period_clean = 'all' or f.won_at >= week_start
    group by f.user_id
  ),
  ranked as (
    select s.user_id, s.score,
           row_number() over (order by s.score desc, s.reached_at asc, s.user_id) as rank
    from scores s
    join auth.users u on u.id = s.user_id
    where not coalesce(u.is_anonymous, false)
      and not (u.banned_until is not null and u.banned_until > now())
      and not exists (select 1 from private.admins ad where ad.user_id = s.user_id)
  ),
  shown as (
    select r.rank, r.score, r.user_id,
           coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), 'لاعب') as name,
           coalesce(pa.avatar_id, default_avatar) as avatar_id,
           pid.public_id
    from ranked r
    join auth.users u on u.id = r.user_id
    left join public.player_avatars pa on pa.user_id = r.user_id
    left join public.player_public_ids pid on pid.user_id = r.user_id
  )
  select jsonb_build_object(
    'period', period_clean,
    'resets_at', case when period_clean = 'weekly' then week_start + interval '7 days' else null end,
    'total', (select count(*) from ranked),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', s.rank, 'score', s.score, 'name', s.name, 'avatar_id', s.avatar_id,
        'public_id', s.public_id, 'is_me', s.user_id = current_user_id
      ) order by s.rank)
      from shown s where s.rank <= limit_clean
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object('rank', s.rank, 'score', s.score, 'name', s.name, 'avatar_id', s.avatar_id,
                                'public_id', s.public_id, 'is_me', true)
      from shown s where s.user_id = current_user_id
    )
  )
  into result;

  return result;
end;
$$;

-- A player's public profile by public number. Returns null for a number that does not exist or that is
-- hidden (guests, banned players, admins). No email and no account id are returned.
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
  today date := private.damascus_today();
  week_start timestamptz := date_trunc('week', timezone('Asia/Damascus', now())) at time zone 'Asia/Damascus';
  profile_name text;
  joined timestamptz;
  default_avatar text;
  avatar text;
  solved integer;
  solved_week integer;
  played integer;
  lost integer;
  fastest integer;
  active_days integer;
  rank_all integer;
  game record;
  running integer := 0;
  best_win_streak integer := 0;
  win_day date;
  previous_day date;
  day_run integer := 0;
  best_day_streak integer := 0;
  current_day_streak integer := 0;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select p.user_id into target from public.player_public_ids p where p.public_id = p_public_id;
  if target is null then return null; end if;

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

  select count(*) filter (where cp.has_won)::integer,
         coalesce(sum(cp.games_played), 0)::integer,
         coalesce(sum(cp.losses), 0)::integer
  into solved, played, lost
  from public.challenge_progress cp where cp.user_id = target;

  select count(*)::integer into solved_week
  from (
    select r.challenge_id
    from public.challenge_runs r
    where r.user_id = target and r.status = 'won' and r.finished_at is not null
    group by r.challenge_id
    having min(r.finished_at) >= week_start
  ) w;

  select min(floor(extract(epoch from (r.finished_at - r.started_at))))::integer
  into fastest
  from public.challenge_runs r
  where r.user_id = target and r.status = 'won' and r.finished_at is not null;

  select count(distinct (timezone('Asia/Damascus', r.finished_at))::date)::integer
  into active_days
  from public.challenge_runs r
  where r.user_id = target and r.status <> 'in_progress' and r.finished_at is not null;

  -- All-time rank, computed the same way as the leaderboard.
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

  -- Best win streak (same rule as the profile: plays after a challenge's first win are ignored).
  for game in
    select r.status
    from public.challenge_runs r
    where r.user_id = target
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
      best_win_streak := greatest(best_win_streak, running);
    else
      running := 0;
    end if;
  end loop;

  -- Daily streak: consecutive Damascus days with at least one win.
  for win_day in
    select distinct (timezone('Asia/Damascus', r.finished_at))::date as d
    from public.challenge_runs r
    where r.user_id = target and r.status = 'won' and r.finished_at is not null
    order by d
  loop
    if previous_day is not null and win_day = previous_day + 1 then
      day_run := day_run + 1;
    else
      day_run := 1;
    end if;
    best_day_streak := greatest(best_day_streak, day_run);
    previous_day := win_day;
  end loop;
  if previous_day is not null and previous_day >= today - 1 then
    current_day_streak := day_run;
  end if;

  return jsonb_build_object(
    'public_id', p_public_id,
    'name', profile_name,
    'avatar_id', avatar,
    'joined_at', joined,
    'solved', coalesce(solved, 0),
    'solved_week', coalesce(solved_week, 0),
    'played', coalesce(played, 0),
    'lost', coalesce(lost, 0),
    'rank', rank_all,
    'best_win_streak', best_win_streak,
    'best_day_streak', best_day_streak,
    'current_day_streak', current_day_streak,
    'fastest_win_seconds', fastest,
    'active_days', coalesce(active_days, 0)
  );
end;
$$;

revoke all on function public.get_leaderboard(text, integer) from public, anon;
revoke all on function public.get_public_profile(bigint) from public, anon;
grant execute on function public.get_leaderboard(text, integer) to authenticated;
grant execute on function public.get_public_profile(bigint) to authenticated;
