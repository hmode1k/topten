-- Player avatars: the library (with unlock rules) and each player's choice.
-- The pictures themselves are drawn in the app from a seed (DiceBear pixel-art, CC0); this only holds ids and rules.
-- Rule types: free, best_streak (days in a row with a win), wins (challenges won).

create table if not exists public.avatars (
  id text primary key,
  unlock_type text not null default 'free' check (unlock_type in ('free', 'best_streak', 'wins')),
  unlock_value integer not null default 0 check (unlock_value >= 0),
  is_default boolean not null default false,
  sort_order integer not null default 0
);
create unique index if not exists avatars_one_default on public.avatars (is_default) where is_default;

create table if not exists public.player_avatars (
  user_id uuid primary key references auth.users(id) on delete cascade,
  avatar_id text not null references public.avatars(id),
  updated_at timestamptz not null default now()
);

alter table public.avatars enable row level security;
alter table public.player_avatars enable row level security;
revoke all on public.avatars from anon, authenticated;
revoke all on public.player_avatars from anon, authenticated;
-- No direct access: everything goes through the two functions below.

insert into public.avatars (id, unlock_type, unlock_value, is_default, sort_order) values
  ('a01', 'free', 0, true, 1),
  ('a02', 'free', 0, false, 2),
  ('a03', 'free', 0, false, 3),
  ('a04', 'free', 0, false, 4),
  ('a05', 'free', 0, false, 5),
  ('a06', 'free', 0, false, 6),
  ('a07', 'free', 0, false, 7),
  ('a08', 'free', 0, false, 8),
  ('a09', 'free', 0, false, 9),
  ('a10', 'free', 0, false, 10),
  ('a11', 'free', 0, false, 11),
  ('a12', 'free', 0, false, 12),
  ('a13', 'free', 0, false, 13),
  ('a14', 'free', 0, false, 14),
  ('a15', 'free', 0, false, 15),
  ('a16', 'free', 0, false, 16),
  ('a17', 'best_streak', 3, false, 17),
  ('a18', 'best_streak', 7, false, 18),
  ('a19', 'best_streak', 14, false, 19),
  ('a20', 'best_streak', 30, false, 20),
  ('a21', 'wins', 10, false, 21),
  ('a22', 'wins', 25, false, 22),
  ('a23', 'wins', 50, false, 23),
  ('a24', 'wins', 100, false, 24)
on conflict (id) do update
  set unlock_type = excluded.unlock_type, unlock_value = excluded.unlock_value,
      is_default = excluded.is_default, sort_order = excluded.sort_order;

-- Longest run of days in a row with at least one won run (Damascus days), ever.
create or replace function private.player_best_streak(p_user_id uuid)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  win_day date;
  previous_day date;
  run_length integer := 0;
  best integer := 0;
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
    best := greatest(best, run_length);
    previous_day := win_day;
  end loop;
  return best;
end;
$$;
revoke all on function private.player_best_streak(uuid) from public, anon, authenticated;

create or replace function private.player_win_count(p_user_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer from public.challenge_progress p where p.user_id = p_user_id and p.has_won;
$$;
revoke all on function private.player_win_count(uuid) from public, anon, authenticated;

create or replace function public.get_avatar_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  best integer;
  wins integer;
  chosen text;
begin
  if current_user_id is null then raise exception 'Sign in is required.'; end if;

  best := private.player_best_streak(current_user_id);
  wins := private.player_win_count(current_user_id);

  select coalesce(
           (select pa.avatar_id from public.player_avatars pa where pa.user_id = current_user_id),
           (select a.id from public.avatars a where a.is_default)
         )
  into chosen;

  return jsonb_build_object(
    'selected', chosen,
    'best_streak', best,
    'wins', wins,
    'avatars', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id,
        'unlock_type', a.unlock_type,
        'unlock_value', a.unlock_value,
        'unlocked', (a.unlock_type = 'free'
                     or (a.unlock_type = 'best_streak' and best >= a.unlock_value)
                     or (a.unlock_type = 'wins' and wins >= a.unlock_value))
      ) order by a.sort_order)
      from public.avatars a
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.set_avatar(p_avatar_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  rule record;
  unlocked boolean;
begin
  if current_user_id is null then raise exception 'Sign in is required.'; end if;

  select * into rule from public.avatars a where a.id = p_avatar_id;
  if not found then raise exception 'Unknown avatar.'; end if;

  unlocked := rule.unlock_type = 'free'
    or (rule.unlock_type = 'best_streak' and private.player_best_streak(current_user_id) >= rule.unlock_value)
    or (rule.unlock_type = 'wins' and private.player_win_count(current_user_id) >= rule.unlock_value);
  if not unlocked then raise exception 'This avatar is locked.'; end if;

  insert into public.player_avatars (user_id, avatar_id)
  values (current_user_id, p_avatar_id)
  on conflict (user_id) do update set avatar_id = excluded.avatar_id, updated_at = now();
end;
$$;

revoke all on function public.get_avatar_state() from public, anon;
grant execute on function public.get_avatar_state() to authenticated;
revoke all on function public.set_avatar(text) from public, anon;
grant execute on function public.set_avatar(text) to authenticated;
