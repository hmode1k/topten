-- Deleting a category failed whenever any suggestion row still pointed at it, even rejected or approved ones
-- (those rows stay in the table). Now the finished ones (approved / rejected) are removed together with the category,
-- and only suggestions still waiting for a decision block it.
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
  if exists (select 1 from public.suggestions s where s.category_id = p_id and s.status = 'pending') then
    raise exception 'Pending suggestions still use this category. Approve or reject them first.';
  end if;

  -- Their answers and votes go with them (on delete cascade).
  delete from public.suggestions where category_id = p_id;
  delete from public.categories where id = p_id;
  if not found then raise exception 'Category not found.'; end if;
end;
$$;
