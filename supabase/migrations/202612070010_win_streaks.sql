-- Win streak: challenges won in a row (a loss or a left-midway game resets it), current and best.
-- Only games that count for the player's stats are used: plays of a challenge after its first win are ignored
-- (the same rule as "stats freeze after a win"), so replaying an old win cannot pad the streak.

create or replace function public.get_win_streaks()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  game record;
  running integer := 0;
  best integer := 0;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  for game in
    select r.status
    from public.challenge_runs r
    where r.user_id = current_user_id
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

revoke all on function public.get_win_streaks() from public, anon;
grant execute on function public.get_win_streaks() to authenticated;
