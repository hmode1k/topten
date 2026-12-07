-- Leaderboard (update: admin accounts are no longer hidden): players ranked by how many different challenges they have solved.
-- A challenge counts once, on the day of its first win. 'weekly' only counts first wins since Monday
-- (Damascus time); 'all' counts every first win. Ties: whoever reached that number first ranks higher.
-- Only players with an account appear (no guests, no banned players). Admin accounts DO appear (changed from the first version). No ids or emails leave the server.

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
  ),
  shown as (
    select r.rank, r.score, r.user_id,
           coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), 'لاعب') as name,
           coalesce(pa.avatar_id, default_avatar) as avatar_id
    from ranked r
    join auth.users u on u.id = r.user_id
    left join public.player_avatars pa on pa.user_id = r.user_id
  )
  select jsonb_build_object(
    'period', period_clean,
    'resets_at', case when period_clean = 'weekly' then week_start + interval '7 days' else null end,
    'total', (select count(*) from ranked),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', s.rank, 'score', s.score, 'name', s.name, 'avatar_id', s.avatar_id, 'is_me', s.user_id = current_user_id
      ) order by s.rank)
      from shown s where s.rank <= limit_clean
    ), '[]'::jsonb),
    'me', (
      select jsonb_build_object('rank', s.rank, 'score', s.score, 'name', s.name, 'avatar_id', s.avatar_id, 'is_me', true)
      from shown s where s.user_id = current_user_id
    )
  )
  into result;

  return result;
end;
$$;

revoke all on function public.get_leaderboard(text, integer) from public, anon;
grant execute on function public.get_leaderboard(text, integer) to authenticated;
