-- A category suggested together with a challenge is also its own suggestion: players vote on the
-- category by itself, whatever happens to the challenge. It is listed under "categories".
-- The extra category row has no author_id (so it does not count toward the author's daily limit);
-- author_name still shows who proposed it.

create or replace function private.suggest_category_from_challenge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'challenge' and new.new_category_name is not null
     and not exists (select 1 from public.categories c where lower(c.name) = lower(new.new_category_name))
     and not exists (
       select 1 from public.suggestions s
       where s.kind = 'category' and s.status = 'pending' and lower(s.title) = lower(new.new_category_name)
     ) then
    insert into public.suggestions (kind, title, author_id, author_name)
    values ('category', new.new_category_name, null, new.author_name);
  end if;
  return null;
end;
$$;
revoke all on function private.suggest_category_from_challenge() from public, anon, authenticated;

drop trigger if exists suggestions_category_from_challenge on public.suggestions;
create trigger suggestions_category_from_challenge
after insert on public.suggestions
for each row execute function private.suggest_category_from_challenge();

-- Challenges already waiting with a new category get their category suggestion too.
insert into public.suggestions (kind, title, author_id, author_name)
select distinct on (lower(s.new_category_name)) 'category', s.new_category_name, null, s.author_name
from public.suggestions s
where s.kind = 'challenge' and s.status = 'pending' and s.new_category_name is not null
  and not exists (select 1 from public.categories c where lower(c.name) = lower(s.new_category_name))
  and not exists (
    select 1 from public.suggestions t
    where t.kind = 'category' and t.status = 'pending' and lower(t.title) = lower(s.new_category_name)
  )
order by lower(s.new_category_name), s.created_at;

-- When a category is created (by approving its suggestion, or by approving a challenge that brought it),
-- the waiting category suggestions with that name are closed as approved.
create or replace function private.close_category_suggestions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.suggestions
  set status = 'approved', reviewed_at = now()
  where kind = 'category' and status = 'pending' and lower(title) = lower(new.name);
  return null;
end;
$$;
revoke all on function private.close_category_suggestions() from public, anon, authenticated;

drop trigger if exists categories_close_suggestions on public.categories;
create trigger categories_close_suggestions
after insert on public.categories
for each row execute function private.close_category_suggestions();
