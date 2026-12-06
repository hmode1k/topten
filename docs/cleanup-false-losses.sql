-- One-time cleanup of false losses (Dec 4-5, 2026), run by hand in the Supabase SQL editor.
-- A bug closed new runs a moment after they started: status 'abandoned', no guesses, a few seconds long.
-- Each one counted as a played game and a loss and left a lost mark on the challenge.
-- STEP 1 (preview, changes nothing): how many there are.
-- STEP 2: the cleanup (removes those runs and corrects the counts). Hearts are not touched: they refilled by the timer.

-- STEP 1
select count(*) as false_runs, count(distinct user_id) as players
from public.challenge_runs r
where r.status = 'abandoned'
  and r.started_at >= timestamptz '2026-12-04 00:00+03'
  and r.started_at <  timestamptz '2026-12-06 00:00+03'
  and coalesce(cardinality(r.found_slots), 0) = 0
  and r.strike_count = 0
  and r.finished_at - r.started_at < interval '5 seconds';

-- STEP 2
do $$
begin
  create temp table false_runs on commit drop as
  select r.id, r.user_id, r.challenge_id, r.started_at
  from public.challenge_runs r
  where r.status = 'abandoned'
    and r.started_at >= timestamptz '2026-12-04 00:00+03'
    and r.started_at <  timestamptz '2026-12-06 00:00+03'
    and coalesce(cardinality(r.found_slots), 0) = 0
    and r.strike_count = 0
    and r.finished_at - r.started_at < interval '5 seconds';

  -- Only runs before the player's first win changed the counts (stats are frozen after a win).
  create temp table affected on commit drop as
  select f.user_id, f.challenge_id, count(*) as n
  from false_runs f
  where not exists (
    select 1 from public.challenge_runs w
    where w.user_id = f.user_id and w.challenge_id = f.challenge_id
      and w.status = 'won' and w.finished_at <= f.started_at
  )
  group by f.user_id, f.challenge_id;

  -- The "stats are frozen after a win" trigger would block these corrections, so it is paused for a moment.
  alter table public.challenge_progress disable trigger freeze_stats_after_win;

  update public.challenge_progress p
  set games_played = greatest(p.games_played - a.n, 0),
      losses = greatest(p.losses - a.n, 0),
      last_result = case
        when p.has_won then p.last_result
        when exists (
          select 1 from public.challenge_runs r
          where r.user_id = p.user_id and r.challenge_id = p.challenge_id
            and r.status in ('lost', 'abandoned')
            and r.id not in (select id from false_runs)
        ) then 'lost'
        else null
      end
  from affected a
  where p.user_id = a.user_id and p.challenge_id = a.challenge_id;

  alter table public.challenge_progress enable trigger freeze_stats_after_win;

  delete from public.challenge_runs where id in (select id from false_runs);
end;
$$;
