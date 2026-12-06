-- Admin dashboard: daily challenge scheduling.

create or replace function public.admin_list_dailies()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  return jsonb_build_object(
    'today', private.damascus_today(),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', ch.id,
        'title', ch.title,
        'difficulty', ch.difficulty,
        'is_published', ch.is_published,
        'daily_date', ch.daily_date,
        'answer_count', (select count(*) from private.challenge_answers a where a.challenge_id = ch.id)
      ) order by ch.daily_date)
      from public.challenges ch
      where ch.daily_date is not null
    ), '[]'::jsonb)
  );
end;
$$;

-- Gives the chosen challenges consecutive free days starting at p_start (taken days are skipped),
-- in the order of p_ids. Each needs 10 answers and is published. Returns the last day used.
create or replace function public.admin_schedule_dailies(p_start date, p_ids text[])
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  day date := p_start;
  chosen text;
  found_row record;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  if p_start is null or p_start < private.damascus_today() then
    raise exception 'The start date cannot be in the past.';
  end if;
  if p_ids is null or coalesce(array_length(p_ids, 1), 0) = 0 then
    raise exception 'Choose at least one challenge.';
  end if;
  if array_length(p_ids, 1) > 100 then
    raise exception 'At most 100 at a time.';
  end if;

  foreach chosen in array p_ids loop
    select ch.id, ch.daily_date,
           (select count(*) from private.challenge_answers a where a.challenge_id = ch.id) as answer_count
    into found_row
    from public.challenges ch where ch.id = chosen;

    if not found then raise exception 'Challenge not found.'; end if;
    if found_row.daily_date is not null then
      raise exception 'A chosen challenge is already scheduled as a daily.';
    end if;
    if found_row.answer_count <> 10 then
      raise exception 'Every challenge needs exactly 10 answers.';
    end if;

    while exists (select 1 from public.challenges c where c.daily_date = day) loop
      day := day + 1;
    end loop;

    update public.challenges set daily_date = day, is_published = true where id = chosen;
    day := day + 1;
  end loop;

  return day - 1;
end;
$$;

-- Takes a challenge out of the daily schedule and puts it in a normal category, hidden.
create or replace function public.admin_unschedule_daily(p_id text, p_category_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  if p_category_id is null or p_category_id = 'daily'
     or not exists (select 1 from public.categories c where c.id = p_category_id) then
    raise exception 'Choose a normal category.';
  end if;

  update public.challenges
  set daily_date = null,
      category_id = p_category_id,
      is_published = false,
      sort_order = (select coalesce(max(ch.sort_order), 0) + 1 from public.challenges ch where ch.category_id = p_category_id)
  where id = p_id and daily_date is not null;
  if not found then raise exception 'That challenge is not a scheduled daily.'; end if;
end;
$$;

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('admin_list_dailies', 'admin_schedule_dailies', 'admin_unschedule_daily')
  loop
    execute format('revoke all on function %s from public, anon', f.signature);
    execute format('grant execute on function %s to authenticated', f.signature);
  end loop;
end;
$$;
