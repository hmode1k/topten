-- Player suggestions: challenges and categories, with up/down votes.
-- Everything goes through functions; the tables cannot be read or written directly from the browser.
-- Answers are kept in a private table so they never reach other players.

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('challenge', 'category')),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 300),
  -- A challenge uses an existing category (category_id) or proposes a new one (new_category_name), never both.
  -- For kind 'category', title is the proposed category name and both stay empty.
  category_id text references public.categories(id) on delete restrict,
  new_category_name text check (char_length(new_category_name) between 1 and 60),
  author_id uuid references auth.users(id) on delete cascade,
  author_name text check (char_length(author_name) <= 30),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  score integer not null default 0,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    (kind = 'category' and category_id is null and new_category_name is null)
    or (kind = 'challenge' and ((category_id is not null)::int + (new_category_name is not null)::int) = 1)
  )
);

-- The same player cannot send the same headline twice.
create unique index if not exists suggestions_author_title_idx
  on public.suggestions (author_id, kind, lower(title));
create index if not exists suggestions_list_idx
  on public.suggestions (kind, status, score desc, created_at desc);
create index if not exists suggestions_category_idx
  on public.suggestions (category_id) where category_id is not null;

create table if not exists private.suggestion_answers (
  suggestion_id uuid primary key references public.suggestions(id) on delete cascade,
  answers text[] not null
);

create table if not exists public.suggestion_votes (
  suggestion_id uuid not null references public.suggestions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (suggestion_id, user_id)
);

alter table public.suggestions enable row level security;
alter table public.suggestion_votes enable row level security;
alter table private.suggestion_answers enable row level security;
revoke all on public.suggestions from public, anon, authenticated;
revoke all on public.suggestion_votes from public, anon, authenticated;
revoke all on private.suggestion_answers from public, anon, authenticated;

-- Keeps suggestions.score equal to the sum of the votes (also when a vote is removed or its voter is deleted).
create or replace function private.apply_vote_to_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.suggestions set score = score + new.value where id = new.suggestion_id;
  elsif tg_op = 'DELETE' then
    update public.suggestions set score = score - old.value where id = old.suggestion_id;
  else
    update public.suggestions set score = score + new.value - old.value where id = new.suggestion_id;
  end if;
  return null;
end;
$$;
revoke all on function private.apply_vote_to_score() from public, anon, authenticated;

drop trigger if exists suggestion_votes_score on public.suggestion_votes;
create trigger suggestion_votes_score
after insert or update or delete on public.suggestion_votes
for each row execute function private.apply_vote_to_score();

-- Creates a suggestion. Accounts only (guests are refused). Returns the new id.
create or replace function public.create_suggestion(
  p_kind text,
  p_title text,
  p_description text default '',
  p_category_id text default null,
  p_new_category_name text default null,
  p_answers text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  is_guest boolean;
  title_clean text := btrim(coalesce(p_title, ''));
  description_clean text := btrim(coalesce(p_description, ''));
  new_category_clean text := nullif(btrim(coalesce(p_new_category_name, '')), '');
  cleaned_answers text[] := '{}';
  answer_item text;
  seen text[] := '{}';
  name_clean text;
  new_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select u.is_anonymous, nullif(left(btrim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), 30), '')
  into is_guest, name_clean
  from auth.users u where u.id = current_user_id;
  if is_guest then
    raise exception 'An account is required to suggest.';
  end if;

  if p_kind not in ('challenge', 'category') then
    raise exception 'Unknown suggestion type.';
  end if;
  if char_length(title_clean) < 1 or char_length(title_clean) > 100 then
    raise exception 'The headline must be 1 to 100 characters.';
  end if;
  if char_length(description_clean) > 300 then
    raise exception 'The description is too long.';
  end if;

  if (select count(*) from public.suggestions s
      where s.author_id = current_user_id and s.created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Daily suggestion limit reached.';
  end if;

  if p_kind = 'category' then
    if exists (select 1 from public.categories c where lower(c.name) = lower(title_clean)) then
      raise exception 'That category already exists.';
    end if;
    p_category_id := null;
    new_category_clean := null;
  else
    if (p_category_id is not null)::int + (new_category_clean is not null)::int <> 1 then
      raise exception 'Choose a category or suggest a new one.';
    end if;
    if p_category_id is not null and not exists (
      select 1 from public.categories c where c.id = p_category_id and c.is_published
    ) then
      raise exception 'Unknown category.';
    end if;
    if new_category_clean is not null then
      if char_length(new_category_clean) > 60 then
        raise exception 'The category name is too long.';
      end if;
      if exists (select 1 from public.categories c where lower(c.name) = lower(new_category_clean)) then
        raise exception 'That category already exists.';
      end if;
    end if;

    foreach answer_item in array coalesce(p_answers, '{}') loop
      answer_item := btrim(coalesce(answer_item, ''));
      if answer_item = '' or lower(answer_item) = any(seen) then continue; end if;
      if char_length(answer_item) > 60 then
        raise exception 'An answer is too long.';
      end if;
      seen := seen || lower(answer_item);
      cleaned_answers := cleaned_answers || answer_item;
    end loop;
    if coalesce(array_length(cleaned_answers, 1), 0) > 10 then
      raise exception 'At most 10 answers.';
    end if;
  end if;

  begin
    insert into public.suggestions
      (kind, title, description, category_id, new_category_name, author_id, author_name)
    values
      (p_kind, title_clean, description_clean, p_category_id, new_category_clean, current_user_id, name_clean)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'You already suggested this.';
  end;

  if coalesce(array_length(cleaned_answers, 1), 0) > 0 then
    insert into private.suggestion_answers (suggestion_id, answers) values (new_id, cleaned_answers);
  end if;

  return new_id;
end;
$$;

-- The pending suggestions of one kind, without answers, with the caller's own vote.
create or replace function public.list_suggestions(
  p_kind text default 'challenge',
  p_category_id text default null,
  p_sort text default 'top',
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  kind text,
  title text,
  description text,
  category_id text,
  category_name text,
  author_name text,
  score integer,
  my_vote smallint,
  is_mine boolean,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  return query
  select s.id, s.kind, s.title, s.description, s.category_id,
         coalesce(c.name, s.new_category_name) as category_name,
         s.author_name, s.score,
         coalesce(v.value, 0::smallint) as my_vote,
         (s.author_id = current_user_id) as is_mine,
         s.created_at
  from public.suggestions s
  left join public.categories c on c.id = s.category_id
  left join public.suggestion_votes v on v.suggestion_id = s.id and v.user_id = current_user_id
  where s.status = 'pending'
    and s.kind = p_kind
    and (p_category_id is null or s.category_id = p_category_id)
  order by (case when p_sort = 'top' then s.score end) desc nulls last, s.created_at desc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
end;
$$;

-- Sets the caller's vote (1, -1, or 0 to remove it). Guests may vote. Returns the new score.
create or replace function public.vote_on_suggestion(p_suggestion_id uuid, p_value smallint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  suggestion record;
  new_score integer;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;
  if p_value not in (-1, 0, 1) then
    raise exception 'Invalid vote.';
  end if;

  select s.author_id, s.status into suggestion from public.suggestions s where s.id = p_suggestion_id;
  if not found or suggestion.status <> 'pending' then
    raise exception 'This suggestion is no longer available.';
  end if;
  if suggestion.author_id = current_user_id then
    raise exception 'You cannot vote on your own suggestion.';
  end if;

  if p_value = 0 then
    delete from public.suggestion_votes where suggestion_id = p_suggestion_id and user_id = current_user_id;
  else
    insert into public.suggestion_votes (suggestion_id, user_id, value)
    values (p_suggestion_id, current_user_id, p_value)
    on conflict (suggestion_id, user_id) do update set value = excluded.value;
  end if;

  select s.score into new_score from public.suggestions s where s.id = p_suggestion_id;
  return new_score;
end;
$$;

revoke all on function public.create_suggestion(text, text, text, text, text, text[]) from public, anon;
revoke all on function public.list_suggestions(text, text, text, integer, integer) from public, anon;
revoke all on function public.vote_on_suggestion(uuid, smallint) from public, anon;
grant execute on function public.create_suggestion(text, text, text, text, text, text[]) to authenticated;
grant execute on function public.list_suggestions(text, text, text, integer, integer) to authenticated;
grant execute on function public.vote_on_suggestion(uuid, smallint) to authenticated;
