-- Once a challenge has been won, later plays of it no longer change the player's statistics.
-- A trigger keeps this rule in one place instead of editing every run function.

create or replace function private.freeze_stats_after_win()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.has_won then
    new.games_played := old.games_played;
    new.wins := old.wins;
    new.losses := old.losses;
    new.last_result := old.last_result;
  end if;
  return new;
end;
$$;

drop trigger if exists freeze_stats_after_win on public.challenge_progress;
create trigger freeze_stats_after_win
  before update on public.challenge_progress
  for each row execute function private.freeze_stats_after_win();
