create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.challenge_answers (
  challenge_id text not null references public.challenges(id) on delete cascade,
  slot smallint not null check (slot between 1 and 10),
  answer_label text not null,
  accepted_aliases text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (challenge_id, slot)
);

alter table private.challenge_answers enable row level security;
revoke all on private.challenge_answers from public, anon, authenticated;

create or replace function private.normalize_guess(input text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    translate(lower(coalesce(input, '')), 'أإآٱىـًٌٍَُِّْٰ', 'ااااي'),
    '[^[:alnum:]]',
    '',
    'g'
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
  if left_value = right_value or abs(left_length - right_length) > 1 then
    return false;
  end if;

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

  if left_index <= left_length or right_index <= right_length then
    edits := edits + 1;
  end if;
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
    from private.challenge_answers
    where challenge_id = new.id;

    if answer_count <> 10 then
      raise exception 'A challenge must have exactly 10 answer slots before it can be published.';
    end if;
  end if;
  return new;
end;
$$;

create trigger require_ten_answers_before_publish
  before insert or update of is_published on public.challenges
  for each row execute function private.check_challenge_answer_count();

create or replace function private.unpublish_incomplete_challenge()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.challenges
    where id = old.challenge_id and is_published
  ) and (
    select count(*) from private.challenge_answers
    where challenge_id = old.challenge_id
  ) <> 10 then
    update public.challenges set is_published = false where id = old.challenge_id;
  end if;
  return old;
end;
$$;

create trigger unpublish_challenge_after_answer_delete
  after delete on private.challenge_answers
  for each row execute function private.unpublish_incomplete_challenge();

-- Hide starter catalog rows until their answer sets are complete.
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

create or replace function public.check_challenge_guess(p_challenge_id text, p_guess text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_input text;
  match_count integer;
  matched_slot smallint;
  matched_answer text;
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to submit a guess.';
  end if;

  if not exists (
    select 1 from public.challenges
    where id = p_challenge_id and is_published
  ) then
    raise exception 'Challenge is not published.';
  end if;

  normalized_input := private.normalize_guess(p_guess);
  if normalized_input = '' then
    return jsonb_build_object('correct', false);
  end if;

  select count(*), min(a.slot), min(a.answer_label)
  into match_count, matched_slot, matched_answer
  from private.challenge_answers as a
  where a.challenge_id = p_challenge_id
    and exists (
      select 1
      from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
      where private.normalize_guess(candidate.value) = normalized_input
    );

  if match_count = 1 then
    return jsonb_build_object('correct', true, 'slot', matched_slot, 'answer', matched_answer);
  elsif match_count > 1 then
    return jsonb_build_object('correct', false, 'ambiguous', true);
  end if;

  if char_length(normalized_input) >= 6 then
    select count(*), min(a.slot), min(a.answer_label)
    into match_count, matched_slot, matched_answer
    from private.challenge_answers as a
    where a.challenge_id = p_challenge_id
      and exists (
        select 1
        from unnest(array_prepend(a.answer_label, a.accepted_aliases)) as candidate(value)
        where char_length(private.normalize_guess(candidate.value)) >= 6
          and private.is_one_edit_away(
            normalized_input,
            private.normalize_guess(candidate.value)
          )
      );

    if match_count = 1 then
      return jsonb_build_object('correct', true, 'slot', matched_slot, 'answer', matched_answer);
    end if;
  end if;

  return jsonb_build_object('correct', false);
end;
$$;

revoke all on function public.check_challenge_guess(text, text) from public, anon;
grant execute on function public.check_challenge_guess(text, text) to authenticated;

