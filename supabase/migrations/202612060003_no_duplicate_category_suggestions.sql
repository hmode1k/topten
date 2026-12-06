-- Suggesting a category that is already waiting for review is refused (players choose it from the list
-- when they suggest a challenge instead). Same function as before with that one check added.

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
    -- Someone already suggested this category: players pick it from the list when they suggest a challenge.
    if exists (
      select 1 from public.suggestions s
      where s.kind = 'category' and s.status = 'pending' and lower(s.title) = lower(title_clean)
    ) then
      raise exception 'That category was already suggested.';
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
