create schema if not exists private;

create table if not exists private.challenge_answers (
  challenge_id text not null references public.challenges(id) on delete cascade,
  slot smallint not null check (slot between 1 and 10),
  answer_label text not null,
  accepted_aliases text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (challenge_id, slot)
);
alter table private.challenge_answers enable row level security;
revoke all on schema private from public, anon, authenticated;
revoke all on private.challenge_answers from public, anon, authenticated;

create or replace function private.normalize_guess(input text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    translate(lower(coalesce(input, '')), 'أإآٱىـًٌٍَُِّْٰ', 'ااااي'),
    '[^[:alnum:]]', '', 'g'
  );
$$;
revoke all on function private.normalize_guess(text) from public, anon, authenticated;

create or replace function private.is_one_edit_away(left_value text, right_value text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  left_length integer := char_length(left_value);
  right_length integer := char_length(right_value);
  left_index integer := 1;
  right_index integer := 1;
  edits integer := 0;
begin
  if left_value = right_value or abs(left_length - right_length) > 1 then return false; end if;
  while left_index <= left_length and right_index <= right_length loop
    if substr(left_value, left_index, 1) = substr(right_value, right_index, 1) then
      left_index := left_index + 1;
      right_index := right_index + 1;
    else
      edits := edits + 1;
      if edits > 1 then return false; end if;
      if left_length > right_length then
        left_index := left_index + 1;
      elsif right_length > left_length then
        right_index := right_index + 1;
      else
        left_index := left_index + 1;
        right_index := right_index + 1;
      end if;
    end if;
  end loop;
  if left_index <= left_length or right_index <= right_length then edits := edits + 1; end if;
  return edits = 1;
end;
$$;
revoke all on function private.is_one_edit_away(text, text) from public, anon, authenticated;

create or replace function private.check_challenge_answer_count()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  answer_count integer;
begin
  if new.is_published then
    select count(*) into answer_count
    from private.challenge_answers where challenge_id = new.id;
    if answer_count <> 10 then
      raise exception 'A challenge must have exactly 10 answer slots before it can be published.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists require_ten_answers_before_publish on public.challenges;
create trigger require_ten_answers_before_publish
  before insert or update of is_published on public.challenges
  for each row execute function private.check_challenge_answer_count();

update public.challenges set is_published = false where is_published;
insert into private.challenge_answers (challenge_id, slot, answer_label, accepted_aliases) values
  ('minecraft-mobs', 1, 'Zombie', array['زومبي']),
  ('minecraft-mobs', 2, 'Creeper', array['كريبر']),
  ('minecraft-mobs', 3, 'Skeleton', array['سكلتون', 'هيكل عظمي']),
  ('minecraft-mobs', 4, 'Enderman', array['إنديرمان', 'إندرمان']),
  ('minecraft-mobs', 5, 'Spider', array['عنكبوت']),
  ('minecraft-mobs', 6, 'Witch', array['ساحرة']),
  ('minecraft-mobs', 7, 'Slime', array['سلايم']),
  ('minecraft-mobs', 8, 'Villager', array['قروي']),
  ('minecraft-mobs', 9, 'Iron Golem', array['آيرون جولم', 'ايرون جولم']),
  ('minecraft-mobs', 10, 'Warden', array['واردن'])
on conflict (challenge_id, slot) do nothing;
update public.challenges set is_published = true where id = 'minecraft-mobs';

create table if not exists public.challenge_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null references public.challenges(id) on delete cascade,
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  has_won boolean not null default false,
  last_result text check (last_result in ('won', 'lost')),
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create table if not exists public.challenge_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null references public.challenges(id) on delete cascade,
  client_request_id uuid not null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'won', 'lost', 'abandoned')),
  found_slots smallint[] not null default '{}',
  strike_count smallint not null default 0 check (strike_count between 0 and 5),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (user_id, client_request_id)
);

create unique index if not exists one_active_run_per_user_idx
  on public.challenge_runs(user_id)
  where status = 'in_progress';

create index if not exists challenge_runs_user_challenge_idx
  on public.challenge_runs(user_id, challenge_id, started_at desc);

alter table public.challenge_progress enable row level security;
alter table public.challenge_runs enable row level security;

revoke all on public.challenge_progress from anon, authenticated;
revoke all on public.challenge_runs from anon, authenticated;
grant select on public.challenge_progress to authenticated;
grant select on public.challenge_runs to authenticated;

drop policy if exists "Players can read their own challenge progress" on public.challenge_progress;
create policy "Players can read their own challenge progress"
  on public.challenge_progress for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Players can read their own challenge runs" on public.challenge_runs;
create policy "Players can read their own challenge runs"
  on public.challenge_runs for select to authenticated
  using (user_id = (select auth.uid()));

drop function if exists public.check_challenge_guess(text, text);
drop function if exists public.check_challenge_guess(uuid, text);

create or replace function public.start_challenge_run(
  p_challenge_id text,
  p_client_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  run_id uuid;
  abandoned_run record;
begin
  if current_user_id is null then
    raise exception 'Sign in is required to start a challenge.';
  end if;

  if exists (
    select 1 from public.challenge_runs
    where user_id = current_user_id and client_request_id = p_client_request_id
  ) then
    select id into run_id
    from public.challenge_runs
    where user_id = current_user_id and client_request_id = p_client_request_id;
    return run_id;
  end if;

  if not exists (
    select 1 from public.challenges c
    where c.id = p_challenge_id
      and c.is_published
      and (select count(*) from private.challenge_answers a where a.challenge_id = c.id) = 10
  ) then
    raise exception 'Challenge is not available to play.';
  end if;

  for abandoned_run in
    update public.challenge_runs
    set status = 'abandoned', finished_at = now()
    where user_id = current_user_id and status = 'in_progress'
    returning challenge_id
  loop
    insert into public.challenge_progress (user_id, challenge_id)
    values (current_user_id, abandoned_run.challenge_id)
    on conflict (user_id, challenge_id) do nothing;

    update public.challenge_progress
    set losses = losses + 1,
        last_result = 'lost',
        updated_at = now()
    where user_id = current_user_id and challenge_id = abandoned_run.challenge_id;
  end loop;

  insert into public.challenge_progress (user_id, challenge_id)
  values (current_user_id, p_challenge_id)
  on conflict (user_id, challenge_id) do nothing;

  update public.challenge_progress
  set games_played = games_played + case when has_won then 0 else 1 end,
      updated_at = now()
  where user_id = current_user_id and challenge_id = p_challenge_id;

  insert into public.challenge_runs (user_id, challenge_id, client_request_id)
  values (current_user_id, p_challenge_id, p_client_request_id)
  returning id into run_id;

  return run_id;
end;
$$;

revoke all on function public.start_challenge_run(text, uuid) from public, anon;
grant execute on function public.start_challenge_run(text, uuid) to authenticated;

create or replace function public.check_challenge_guess(p_run_id uuid, p_guess text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  v_challenge_id text;
  v_run_status text;
  v_current_found_slots smallint[];
  v_current_strikes smallint;
  normalized_input text;
  match_count integer;
  matched_slot smallint;
  matched_answer text;
  v_next_strikes smallint;
  v_next_found_slots smallint[];
  v_run_won boolean;
  v_run_lost boolean;
begin
  if current_user_id is null then
    raise exception 'Sign in is required to submit a guess.';
  end if;

  select r.challenge_id, r.status, r.found_slots, r.strike_count
  into v_challenge_id, v_run_status, v_current_found_slots, v_current_strikes
  from public.challenge_runs r
  where r.id = p_run_id and r.user_id = current_user_id
  for update;

  if not found then
    raise exception 'Challenge run was not found.';
  end if;
  if v_run_status <> 'in_progress' then
    raise exception 'This challenge run has ended.';
  end if;

  normalized_input := private.normalize_guess(p_guess);
  if normalized_input = '' then
    return jsonb_build_object(
      'correct', false,
      'strikes', v_current_strikes,
      'won', false,
      'lost', false
    );
  end if;

  select count(*), min(a.slot), min(a.answer_label)
  into match_count, matched_slot, matched_answer
  from private.challenge_answers a
  where a.challenge_id = v_challenge_id
    and exists (
      select 1
      from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
      where private.normalize_guess(candidate.value) = normalized_input
    );

  if match_count = 0 and char_length(normalized_input) >= 6 then
    select count(*), min(a.slot), min(a.answer_label)
    into match_count, matched_slot, matched_answer
    from private.challenge_answers a
    where a.challenge_id = v_challenge_id
      and exists (
        select 1
        from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
        where char_length(private.normalize_guess(candidate.value)) >= 6
          and private.is_one_edit_away(
            normalized_input,
            private.normalize_guess(candidate.value)
          )
      );
  end if;

  if match_count = 1 then
    if matched_slot = any(v_current_found_slots) then
      return jsonb_build_object(
        'correct', true,
        'duplicate', true,
        'slot', matched_slot,
        'answer', matched_answer,
        'strikes', v_current_strikes,
        'won', false,
        'lost', false
      );
    end if;

    v_next_found_slots := array_append(v_current_found_slots, matched_slot);
    v_run_won := cardinality(v_next_found_slots) = 10;

    update public.challenge_runs
    set found_slots = v_next_found_slots,
        status = case when v_run_won then 'won' else 'in_progress' end,
        finished_at = case when v_run_won then now() else null end
    where id = p_run_id;

    if v_run_won then
      update public.challenge_progress
      set wins = wins + 1,
          has_won = true,
          last_result = 'won',
          updated_at = now()
      where user_id = current_user_id and challenge_id = v_challenge_id;
    end if;

    return jsonb_build_object(
      'correct', true,
      'slot', matched_slot,
      'answer', matched_answer,
      'strikes', v_current_strikes,
      'won', v_run_won,
      'lost', false
    );
  end if;

  v_next_strikes := v_current_strikes + 1;
  v_run_lost := v_next_strikes >= 5;

  update public.challenge_runs
  set strike_count = v_next_strikes,
      status = case when v_run_lost then 'lost' else 'in_progress' end,
      finished_at = case when v_run_lost then now() else null end
  where id = p_run_id;

  if v_run_lost then
    update public.challenge_progress
    set losses = losses + 1,
        last_result = 'lost',
        updated_at = now()
    where user_id = current_user_id and challenge_id = v_challenge_id;
  end if;

  return jsonb_build_object(
    'correct', false,
    'strikes', v_next_strikes,
    'won', false,
    'lost', v_run_lost
  );
end;
$$;

revoke all on function public.check_challenge_guess(uuid, text) from public, anon;
grant execute on function public.check_challenge_guess(uuid, text) to authenticated;

