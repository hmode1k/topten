-- Players can suggest accepted aliases for each answer when they suggest a challenge.
-- p_answers changes from text[] to jsonb: [{"label": "...", "aliases": ["...", "..."]}, ...].
-- Needs 202612070001_admin_dashboard.sql (private.clean_answer_items, suggestion_answers.items).

drop function if exists public.create_suggestion(text, text, text, text, text, text[], text);

create or replace function public.create_suggestion(
  p_kind text,
  p_title text,
  p_description text default '',
  p_category_id text default null,
  p_new_category_name text default null,
  p_answers jsonb default '[]'::jsonb,
  p_difficulty text default 'medium'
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
  items jsonb := '[]'::jsonb;
  labels text[];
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
    if exists (
      select 1 from public.suggestions s
      where s.kind = 'category' and s.status = 'pending' and lower(s.title) = lower(title_clean)
    ) then
      raise exception 'That category was already suggested.';
    end if;
    p_category_id := null;
    new_category_clean := null;
  else
    if p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
      raise exception 'Invalid difficulty.';
    end if;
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

    -- Trims, removes duplicates and empty ones, limits lengths (at most 10 answers, 20 aliases each).
    items := private.clean_answer_items(p_answers);
  end if;

  begin
    insert into public.suggestions
      (kind, title, description, category_id, new_category_name, difficulty, author_id, author_name)
    values
      (p_kind, title_clean, description_clean, p_category_id, new_category_clean,
       case when p_kind = 'challenge' then p_difficulty end, current_user_id, name_clean)
    returning id into new_id;
  exception when unique_violation then
    raise exception 'You already suggested this.';
  end;

  if jsonb_array_length(items) > 0 then
    select array_agg(e ->> 'label') into labels from jsonb_array_elements(items) as e;
    insert into private.suggestion_answers (suggestion_id, answers, items) values (new_id, labels, items);
  end if;

  return new_id;
end;
$$;

revoke all on function public.create_suggestion(text, text, text, text, text, jsonb, text) from public, anon;
grant execute on function public.create_suggestion(text, text, text, text, text, jsonb, text) to authenticated;
