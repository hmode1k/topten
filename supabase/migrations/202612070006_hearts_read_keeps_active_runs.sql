-- Reading the hearts (get_player_hearts) used to close EVERY open run of the player, including one being played.
-- That is how a run could end by itself and guesses failed with "This challenge run has ended".
-- Now reading the hearts closes only runs that have been open for over an hour (the player left and never came back).
-- Starting another challenge still closes any older open run at once, as before.

-- The old one-argument version is replaced by one with an optional minimum age (default: any age), so existing
-- callers (start_challenge_run, daily start) keep working unchanged.
drop function if exists private.abandon_open_challenge_runs(uuid);

create or replace function private.abandon_open_challenge_runs(
  p_user_id uuid,
  p_min_age interval default interval '0 seconds'
)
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
    where user_id = p_user_id
      and status = 'in_progress'
      and started_at <= clock_timestamp() - p_min_age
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
revoke all on function private.abandon_open_challenge_runs(uuid, interval) from public, anon, authenticated;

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
  -- Only runs left open for over an hour are closed here; a run being played is never touched.
  perform private.abandon_open_challenge_runs(current_user_id, interval '1 hour');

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
