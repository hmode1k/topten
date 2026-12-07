-- Username change with a 14-day cooldown, enforced on the server.
-- 1) private.name_changes remembers when each player last changed their name.
-- 2) A trigger on auth.users refuses to change an existing display name unless it goes through
--    change_display_name() (or the admin function), so the cooldown cannot be skipped with a modified app.
-- 3) change_display_name(name) and get_name_change_status() are the two functions the app calls.

create table if not exists private.name_changes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  changed_at timestamptz not null default now()
);
alter table private.name_changes enable row level security;
revoke all on private.name_changes from public, anon, authenticated;

create or replace function private.protect_display_name()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_name text := coalesce(old.raw_user_meta_data ->> 'display_name', '');
  new_name text := coalesce(new.raw_user_meta_data ->> 'display_name', '');
begin
  -- Setting a first name is always fine; changing or removing an existing one needs the name change functions.
  if new_name is distinct from old_name
     and old_name <> ''
     and coalesce(current_setting('private.name_change_ok', true), '') <> 'on' then
    raise exception 'Use the name change function.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_display_name on auth.users;
create trigger protect_display_name
  before update of raw_user_meta_data on auth.users
  for each row execute function private.protect_display_name();

create or replace function public.get_name_change_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  last_change timestamptz;
  guest boolean;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select coalesce(u.is_anonymous, false) into guest from auth.users u where u.id = current_user_id;
  select n.changed_at into last_change from private.name_changes n where n.user_id = current_user_id;

  return jsonb_build_object(
    'is_guest', coalesce(guest, true),
    'can_change', not coalesce(guest, true) and (last_change is null or last_change <= now() - interval '14 days'),
    'next_change_at', case when last_change is not null and last_change > now() - interval '14 days'
                           then last_change + interval '14 days' else null end
  );
end;
$$;

create or replace function public.change_display_name(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  name_clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  current_name text;
  guest boolean;
  last_change timestamptz;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;

  select coalesce(u.is_anonymous, false), coalesce(u.raw_user_meta_data ->> 'display_name', '')
  into guest, current_name
  from auth.users u where u.id = current_user_id;
  if guest then raise exception 'An account is required.'; end if;

  if char_length(name_clean) < 2 or char_length(name_clean) > 20 then
    raise exception 'The name must be 2 to 20 characters.';
  end if;
  if name_clean ~ '[[:cntrl:]]' then
    raise exception 'The name has invalid characters.';
  end if;
  if name_clean = current_name then
    raise exception 'That is already your name.';
  end if;

  select n.changed_at into last_change from private.name_changes n where n.user_id = current_user_id;
  if last_change is not null and last_change > now() - interval '14 days' then
    raise exception 'You can change your name again later.';
  end if;

  perform set_config('private.name_change_ok', 'on', true);
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', name_clean)
  where id = current_user_id;

  insert into private.name_changes (user_id, changed_at) values (current_user_id, now())
  on conflict (user_id) do update set changed_at = excluded.changed_at;

  return jsonb_build_object('name', name_clean, 'next_change_at', now() + interval '14 days');
end;
$$;

-- The admin rename must pass the trigger too (it has no cooldown).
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

  perform set_config('private.name_change_ok', 'on', true);
  update auth.users
  set raw_user_meta_data = case
        when name_clean = '' then coalesce(raw_user_meta_data, '{}'::jsonb) - 'display_name'
        else coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', name_clean)
      end
  where id = p_user_id;
  if not found then raise exception 'Player not found.'; end if;
end;
$$;

revoke all on function public.get_name_change_status() from public, anon;
revoke all on function public.change_display_name(text) from public, anon;
revoke all on function public.admin_set_user_name(uuid, text) from public, anon;
grant execute on function public.get_name_change_status() to authenticated;
grant execute on function public.change_display_name(text) to authenticated;
grant execute on function public.admin_set_user_name(uuid, text) to authenticated;
