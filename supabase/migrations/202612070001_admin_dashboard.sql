-- Admin dashboard (/admin): who is an admin, and the functions the dashboard calls.
-- Every admin function starts by checking private.is_admin(), so a normal player who calls one directly is refused.
-- Add your admin account with (replace the email):
--   insert into private.admins (user_id) select id from auth.users where email = 'you@example.com';

create schema if not exists private;

create table if not exists private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated;

-- True for a signed-in, non-guest account that is listed in private.admins.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admins a
    join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and not u.is_anonymous
  );
$$;
revoke all on function private.is_admin() from public, anon, authenticated;

-- The dashboard calls this first to decide whether to show itself.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;

-- The suggester's name stays with the challenge made from the suggestion.
alter table public.challenges add column if not exists suggested_by text;
-- Suggestion answers with aliases: [{"label": "...", "aliases": ["...", "..."]}, ...]
alter table private.suggestion_answers add column if not exists items jsonb;

-- Checks and tidies a list of answers: trims, drops empty ones and duplicates, limits lengths and counts.
create or replace function private.clean_answer_items(p_items jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  item jsonb;
  answer_label text;
  alias_value text;
  alias_list jsonb;
  result jsonb := '[]'::jsonb;
  seen text[] := '{}';
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return '[]'::jsonb;
  end if;

  for item in select * from jsonb_array_elements(p_items) loop
    answer_label := btrim(coalesce(item ->> 'label', ''));
    if answer_label = '' or lower(answer_label) = any(seen) then continue; end if;
    if char_length(answer_label) > 60 then
      raise exception 'An answer is too long.';
    end if;
    seen := seen || lower(answer_label);

    alias_list := '[]'::jsonb;
    if jsonb_typeof(item -> 'aliases') = 'array' then
      for alias_value in select jsonb_array_elements_text(item -> 'aliases') loop
        alias_value := btrim(alias_value);
        if alias_value = '' or lower(alias_value) = lower(answer_label) or alias_list @> to_jsonb(alias_value) then
          continue;
        end if;
        if char_length(alias_value) > 60 then
          raise exception 'An alias is too long.';
        end if;
        alias_list := alias_list || to_jsonb(alias_value);
      end loop;
    end if;
    if jsonb_array_length(alias_list) > 20 then
      raise exception 'Too many aliases for one answer.';
    end if;

    result := result || jsonb_build_array(jsonb_build_object('label', answer_label, 'aliases', alias_list));
  end loop;

  if jsonb_array_length(result) > 10 then
    raise exception 'At most 10 answers.';
  end if;
  return result;
end;
$$;
revoke all on function private.clean_answer_items(jsonb) from public, anon, authenticated;

-- The answers of a suggestion with aliases (older suggestions only have plain answers).
create or replace function private.suggestion_items(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select a.items from private.suggestion_answers a where a.suggestion_id = p_id and a.items is not null),
    (select jsonb_agg(jsonb_build_object('label', x, 'aliases', '[]'::jsonb))
       from private.suggestion_answers a, unnest(a.answers) as x
      where a.suggestion_id = p_id),
    '[]'::jsonb
  );
$$;
revoke all on function private.suggestion_items(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Suggestions
-- ---------------------------------------------------------------------------------------------

create or replace function public.admin_list_suggestions(p_status text default 'pending')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id,
      'kind', s.kind,
      'title', s.title,
      'description', s.description,
      'difficulty', s.difficulty,
      'category_id', s.category_id,
      'new_category_name', s.new_category_name,
      'category_name', coalesce(c.name, s.new_category_name),
      'author_name', s.author_name,
      'score', s.score,
      'status', s.status,
      'review_note', s.review_note,
      'created_at', s.created_at,
      'answers', private.suggestion_items(s.id)
    ) order by s.score desc, s.created_at)
    from public.suggestions s
    left join public.categories c on c.id = s.category_id
    where s.status = p_status
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_update_suggestion(
  p_id uuid,
  p_title text,
  p_description text,
  p_category_id text,
  p_new_category_name text,
  p_difficulty text,
  p_answers jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing record;
  title_clean text := btrim(coalesce(p_title, ''));
  description_clean text := btrim(coalesce(p_description, ''));
  category_clean text := nullif(btrim(coalesce(p_category_id, '')), '');
  new_category_clean text := nullif(btrim(coalesce(p_new_category_name, '')), '');
  items jsonb;
  labels text[];
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  select * into existing from public.suggestions where id = p_id for update;
  if not found then raise exception 'Suggestion not found.'; end if;

  if char_length(title_clean) < 1 or char_length(title_clean) > 100 then
    raise exception 'The headline must be 1 to 100 characters.';
  end if;
  if char_length(description_clean) > 300 then
    raise exception 'The description is too long.';
  end if;

  if existing.kind = 'category' then
    update public.suggestions set title = title_clean, description = description_clean where id = p_id;
    return;
  end if;

  if p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
    raise exception 'Invalid difficulty.';
  end if;
  if (category_clean is not null)::int + (new_category_clean is not null)::int <> 1 then
    raise exception 'Choose a category or write a new category name.';
  end if;
  if category_clean is not null and not exists (select 1 from public.categories c where c.id = category_clean) then
    raise exception 'Unknown category.';
  end if;
  if new_category_clean is not null and char_length(new_category_clean) > 60 then
    raise exception 'The category name is too long.';
  end if;

  items := private.clean_answer_items(p_answers);

  update public.suggestions
  set title = title_clean,
      description = description_clean,
      category_id = category_clean,
      new_category_name = new_category_clean,
      difficulty = p_difficulty
  where id = p_id;

  if jsonb_array_length(items) = 0 then
    delete from private.suggestion_answers where suggestion_id = p_id;
  else
    select array_agg(e ->> 'label') into labels from jsonb_array_elements(items) as e;
    insert into private.suggestion_answers (suggestion_id, answers, items)
    values (p_id, labels, items)
    on conflict (suggestion_id) do update set answers = excluded.answers, items = excluded.items;
  end if;
end;
$$;

create or replace function public.admin_reject_suggestion(p_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  update public.suggestions
  set status = 'rejected', reviewed_at = now(), review_note = nullif(btrim(coalesce(p_note, '')), '')
  where id = p_id and status = 'pending';
  if not found then raise exception 'Suggestion not found or already reviewed.'; end if;
end;
$$;

-- Approving a category suggestion creates the category. Approving a challenge suggestion creates the
-- challenge (published) with its 10 answers and aliases, and the category too if it is new.
-- Returns the id of what was created.
create or replace function public.admin_approve_suggestion(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
  items jsonb;
  target_category text;
  created_id text;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  select * into s from public.suggestions where id = p_id for update;
  if not found then raise exception 'Suggestion not found.'; end if;
  if s.status <> 'pending' then raise exception 'This suggestion was already reviewed.'; end if;

  if s.kind = 'category' then
    if exists (select 1 from public.categories c where lower(c.name) = lower(s.title)) then
      raise exception 'That category already exists.';
    end if;
    created_id := 'cat-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.categories (id, name, sort_order, is_published)
    values (
      created_id, s.title,
      (select coalesce(max(c.sort_order), 0) + 1 from public.categories c where c.id <> 'daily'),
      true
    );
  else
    items := private.suggestion_items(p_id);
    if jsonb_array_length(items) <> 10 then
      raise exception 'A challenge needs exactly 10 answers before it can be approved.';
    end if;

    target_category := s.category_id;
    if target_category is null then
      select c.id into target_category from public.categories c
      where lower(c.name) = lower(s.new_category_name) limit 1;
      if target_category is null then
        target_category := 'cat-' || substr(md5(gen_random_uuid()::text), 1, 8);
        insert into public.categories (id, name, sort_order, is_published)
        values (
          target_category, s.new_category_name,
          (select coalesce(max(c.sort_order), 0) + 1 from public.categories c where c.id <> 'daily'),
          true
        );
      end if;
    end if;

    created_id := 'ch-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.challenges (id, category_id, title, description, difficulty, sort_order, is_published, suggested_by)
    values (
      created_id, target_category, s.title, s.description, coalesce(s.difficulty, 'medium'),
      (select coalesce(max(ch.sort_order), 0) + 1 from public.challenges ch where ch.category_id = target_category),
      false, s.author_name
    );

    insert into private.challenge_answers (challenge_id, slot, answer_label, accepted_aliases)
    select created_id, e.ord::smallint, e.item ->> 'label',
           coalesce(array(select jsonb_array_elements_text(e.item -> 'aliases')), '{}'::text[])
    from jsonb_array_elements(items) with ordinality as e(item, ord);

    update public.challenges set is_published = true where id = created_id;
  end if;

  update public.suggestions set status = 'approved', reviewed_at = now() where id = p_id;
  return created_id;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------------------------

create or replace function public.admin_list_categories()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id,
      'name', c.name,
      'sort_order', c.sort_order,
      'is_published', c.is_published,
      'challenge_count', (select count(*) from public.challenges ch where ch.category_id = c.id)
    ) order by c.sort_order, c.name)
    from public.categories c
  ), '[]'::jsonb);
end;
$$;

-- Creates a category (p_id null) or updates one. Returns its id.
create or replace function public.admin_save_category(
  p_id text,
  p_name text,
  p_sort_order integer,
  p_is_published boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  name_clean text := btrim(coalesce(p_name, ''));
  saved_id text := p_id;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  if char_length(name_clean) < 1 or char_length(name_clean) > 60 then
    raise exception 'The category name must be 1 to 60 characters.';
  end if;
  if exists (
    select 1 from public.categories c
    where lower(c.name) = lower(name_clean) and c.id is distinct from p_id
  ) then
    raise exception 'A category with this name already exists.';
  end if;

  if p_id is null then
    saved_id := 'cat-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.categories (id, name, sort_order, is_published)
    values (
      saved_id, name_clean,
      coalesce(p_sort_order, (select coalesce(max(c.sort_order), 0) + 1 from public.categories c where c.id <> 'daily')),
      coalesce(p_is_published, true)
    );
  else
    update public.categories
    set name = name_clean,
        sort_order = coalesce(p_sort_order, sort_order),
        is_published = coalesce(p_is_published, is_published)
    where id = p_id;
    if not found then raise exception 'Category not found.'; end if;
  end if;
  return saved_id;
end;
$$;

create or replace function public.admin_delete_category(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  if p_id = 'daily' then
    raise exception 'The daily category cannot be deleted.';
  end if;
  if exists (select 1 from public.challenges ch where ch.category_id = p_id) then
    raise exception 'Move or delete the challenges in this category first.';
  end if;
  if exists (select 1 from public.suggestions s where s.category_id = p_id) then
    raise exception 'Suggestions still use this category.';
  end if;

  delete from public.categories where id = p_id;
  if not found then raise exception 'Category not found.'; end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Challenges
-- ---------------------------------------------------------------------------------------------

-- The list (without answers). p_category_id null means all categories.
create or replace function public.admin_list_challenges(p_category_id text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ch.id,
      'category_id', ch.category_id,
      'category_name', c.name,
      'title', ch.title,
      'description', ch.description,
      'difficulty', ch.difficulty,
      'is_published', ch.is_published,
      'daily_date', ch.daily_date,
      'suggested_by', ch.suggested_by,
      'answer_count', (select count(*) from private.challenge_answers a where a.challenge_id = ch.id)
    ) order by c.sort_order, ch.sort_order)
    from public.challenges ch
    join public.categories c on c.id = ch.category_id
    where p_category_id is null or ch.category_id = p_category_id
  ), '[]'::jsonb);
end;
$$;

-- One challenge with its answers and aliases, for the edit form.
create or replace function public.admin_get_challenge(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  select jsonb_build_object(
    'id', ch.id,
    'category_id', ch.category_id,
    'title', ch.title,
    'description', ch.description,
    'difficulty', ch.difficulty,
    'is_published', ch.is_published,
    'daily_date', ch.daily_date,
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('label', a.answer_label, 'aliases', to_jsonb(a.accepted_aliases)) order by a.slot)
      from private.challenge_answers a where a.challenge_id = ch.id
    ), '[]'::jsonb)
  )
  into result
  from public.challenges ch
  where ch.id = p_id;

  if result is null then raise exception 'Challenge not found.'; end if;
  return result;
end;
$$;

-- Creates a challenge (p_id null) or updates one. p_answers null leaves the answers as they are.
-- A published challenge needs exactly 10 answers. A daily date moves it to the daily category.
-- Returns its id.
create or replace function public.admin_save_challenge(
  p_id text,
  p_category_id text,
  p_title text,
  p_description text,
  p_difficulty text,
  p_is_published boolean,
  p_daily_date date,
  p_answers jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  title_clean text := btrim(coalesce(p_title, ''));
  description_clean text := btrim(coalesce(p_description, ''));
  category_clean text := nullif(btrim(coalesce(p_category_id, '')), '');
  items jsonb;
  existing record;
  saved_id text := p_id;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  if char_length(title_clean) < 1 or char_length(title_clean) > 100 then
    raise exception 'The headline must be 1 to 100 characters.';
  end if;
  if char_length(description_clean) > 300 then
    raise exception 'The description is too long.';
  end if;
  if p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
    raise exception 'Invalid difficulty.';
  end if;

  if p_daily_date is not null then
    category_clean := 'daily';
  elsif category_clean is null or category_clean = 'daily' then
    raise exception 'Choose a category.';
  end if;
  if not exists (select 1 from public.categories c where c.id = category_clean) then
    raise exception 'Unknown category.';
  end if;

  if p_answers is not null then
    items := private.clean_answer_items(p_answers);
  end if;
  if coalesce(p_is_published, false) and p_answers is not null and jsonb_array_length(items) <> 10 then
    raise exception 'A published challenge needs exactly 10 answers.';
  end if;

  if p_id is null then
    saved_id := 'ch-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.challenges (id, category_id, title, description, difficulty, sort_order, is_published, daily_date)
    values (
      saved_id, category_clean, title_clean, description_clean, p_difficulty,
      (select coalesce(max(ch.sort_order), 0) + 1 from public.challenges ch where ch.category_id = category_clean),
      false, p_daily_date
    );
  else
    select * into existing from public.challenges where id = p_id for update;
    if not found then raise exception 'Challenge not found.'; end if;

    update public.challenges
    set title = title_clean,
        description = description_clean,
        difficulty = p_difficulty,
        is_published = false,
        daily_date = p_daily_date,
        category_id = category_clean,
        sort_order = case
          when p_daily_date is null and category_clean is distinct from existing.category_id
            then (select coalesce(max(ch.sort_order), 0) + 1 from public.challenges ch where ch.category_id = category_clean)
          else sort_order
        end
    where id = p_id;
  end if;

  if p_answers is not null then
    delete from private.challenge_answers where challenge_id = saved_id;
    insert into private.challenge_answers (challenge_id, slot, answer_label, accepted_aliases)
    select saved_id, e.ord::smallint, e.item ->> 'label',
           coalesce(array(select jsonb_array_elements_text(e.item -> 'aliases')), '{}'::text[])
    from jsonb_array_elements(items) with ordinality as e(item, ord);
  end if;

  if coalesce(p_is_published, false) then
    update public.challenges set is_published = true where id = saved_id;
  end if;
  return saved_id;
end;
$$;

create or replace function public.admin_set_challenge_published(p_id text, p_published boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  update public.challenges set is_published = p_published where id = p_id;
  if not found then raise exception 'Challenge not found.'; end if;
end;
$$;

-- Deleting a challenge also deletes every player's progress and runs for it.
create or replace function public.admin_delete_challenge(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  delete from public.challenges where id = p_id;
  if not found then raise exception 'Challenge not found.'; end if;
end;
$$;

-- Only signed-in accounts can call these (and they check private.is_admin() themselves).
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'admin\_%' or p.proname = 'is_admin')
  loop
    execute format('revoke all on function %s from public, anon', f.signature);
    execute format('grant execute on function %s to authenticated', f.signature);
  end loop;
end;
$$;
