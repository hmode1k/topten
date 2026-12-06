-- Profile page: the player's most recent finished games (won, lost or left midway).
-- Only the caller's own runs are read.

create or replace function public.get_recent_games(p_limit integer default 3)
returns jsonb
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

  return coalesce((
    select jsonb_agg(g.item order by g.finished_at desc)
    from (
      select r.finished_at,
             jsonb_build_object(
               'title', ch.title,
               'category_name', case when ch.category_id = 'daily' then 'التحدي اليومي' else c.name end,
               'status', case when r.status = 'won' then 'won' else 'lost' end,
               'found', coalesce(cardinality(r.found_slots), 0),
               'date', (timezone('Asia/Damascus', r.finished_at))::date
             ) as item
      from public.challenge_runs r
      join public.challenges ch on ch.id = r.challenge_id
      join public.categories c on c.id = ch.category_id
      where r.user_id = current_user_id
        and r.status <> 'in_progress'
        and r.finished_at is not null
      order by r.finished_at desc
      limit least(greatest(coalesce(p_limit, 3), 1), 20)
    ) g
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.get_recent_games(integer) from public, anon;
grant execute on function public.get_recent_games(integer) to authenticated;
