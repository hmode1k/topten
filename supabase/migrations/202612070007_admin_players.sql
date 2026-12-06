-- Admin dashboard: players (list, rename, ban, reset hearts, delete).
-- Every function refuses non-admins. Banning, deleting and renaming never apply to yourself or another admin
-- (except renaming). Deleting a player also deletes all their game data and suggestions (everything cascades).

create or replace function public.admin_list_users(
  p_search text default null,
  p_filter text default 'all',
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  search_clean text := nullif(btrim(coalesce(p_search, '')), '');
  result jsonb;
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;

  select jsonb_build_object(
           'total', coalesce(max(p.total_count), 0),
           'users', coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id,
             'email', p.email,
             'display_name', p.display_name,
             'is_anonymous', p.is_anonymous,
             'providers', p.providers,
             'created_at', p.created_at,
             'last_seen', p.last_seen,
             'banned', p.banned,
             'is_admin', p.is_admin,
             'games_played', p.games_played,
             'wins', p.wins
           ) order by p.created_at desc), '[]'::jsonb)
         )
  into result
  from (
    select b.*, count(*) over () as total_count
    from (
      select u.id, u.email, u.is_anonymous, u.created_at,
             nullif(u.raw_user_meta_data ->> 'display_name', '') as display_name,
             coalesce((select string_agg(i.provider, ',' order by i.provider) from auth.identities i where i.user_id = u.id), '') as providers,
             coalesce((select max(s.updated_at) from auth.sessions s where s.user_id = u.id), u.last_sign_in_at) as last_seen,
             (u.banned_until is not null and u.banned_until > now()) as banned,
             exists (select 1 from private.admins a where a.user_id = u.id) as is_admin,
             coalesce((select sum(cp.games_played) from public.challenge_progress cp where cp.user_id = u.id), 0)::integer as games_played,
             coalesce((select count(*) from public.challenge_progress cp where cp.user_id = u.id and cp.has_won), 0)::integer as wins
      from auth.users u
      where (search_clean is null
             or u.email ilike '%' || search_clean || '%'
             or (u.raw_user_meta_data ->> 'display_name') ilike '%' || search_clean || '%'
             or u.id::text = search_clean)
    ) b
    where case coalesce(p_filter, 'all')
            when 'guest' then b.is_anonymous
            when 'email' then b.providers like '%email%'
            when 'google' then b.providers like '%google%'
            when 'banned' then b.banned
            else true
          end
    order by b.created_at desc
    limit least(greatest(coalesce(p_limit, 25), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  ) p;

  return result;
end;
$$;

-- Changes the display name (empty removes it).
create or replace function public.admin_set_user_name(p_user_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  name_clean text := btrim(coalesce(p_name, ''));
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;
  if char_length(name_clean) > 20 then raise exception 'The name is too long (20 characters).'; end if;

  update auth.users
  set raw_user_meta_data = case
        when name_clean = '' then coalesce(raw_user_meta_data, '{}'::jsonb) - 'display_name'
        else coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', name_clean)
      end
  where id = p_user_id;
  if not found then raise exception 'Player not found.'; end if;
end;
$$;

-- Bans or unbans. A ban also signs the player out everywhere (their open access token can still work for up to an hour).
create or replace function public.admin_set_user_banned(p_user_id uuid, p_banned boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;
  if p_user_id = auth.uid() or exists (select 1 from private.admins a where a.user_id = p_user_id) then
    raise exception 'You cannot ban an admin account.';
  end if;

  update auth.users
  set banned_until = case when p_banned then now() + interval '100 years' else null end
  where id = p_user_id;
  if not found then raise exception 'Player not found.'; end if;

  if p_banned then
    delete from auth.sessions where user_id = p_user_id;
  end if;
end;
$$;

-- Gives the player all 3 hearts back and clears the refill timer.
create or replace function public.admin_reset_user_hearts(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;
  if not exists (select 1 from auth.users u where u.id = p_user_id) then
    raise exception 'Player not found.';
  end if;

  insert into public.player_hearts (user_id, balance, first_heart_lost_at)
  values (p_user_id, 3, null)
  on conflict (user_id) do update
    set balance = 3, first_heart_lost_at = null, updated_at = now();
end;
$$;

-- Deletes the account and, with it, all of the player's data and suggestions.
create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;
  if p_user_id = auth.uid() or exists (select 1 from private.admins a where a.user_id = p_user_id) then
    raise exception 'You cannot delete an admin account.';
  end if;

  delete from auth.users where id = p_user_id;
  if not found then raise exception 'Player not found.'; end if;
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
    where n.nspname = 'public'
      and p.proname in ('admin_list_users', 'admin_set_user_name', 'admin_set_user_banned', 'admin_reset_user_hearts', 'admin_delete_user')
  loop
    execute format('revoke all on function %s from public, anon', f.signature);
    execute format('grant execute on function %s to authenticated', f.signature);
  end loop;
end;
$$;
