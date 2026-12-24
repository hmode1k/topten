-- Reserved display names: stops players from naming themselves like the staff or the game.
--
-- The check ignores capital letters, spaces, punctuation, Arabic diacritics, and common look-alike tricks
-- (0 for o, 1 for i, 3 for e, 4 for a, 5 for s, 7 for t, @ for a, $ for s; أ إ آ for ا; ة for ه; ى for ي;
-- Arabic digits like Latin ones). So "A d m i n", "adm1n" and "ADMIN!" are all caught.
--   * "block anywhere at the edges" words: the whole name, or a name that starts or ends with the word
--     (for example "Admin", "Support Team", "Ali Admin").
--   * "exact only" words: only when the whole name is that word (for example "مدير", "مشرف", "owner").
-- To change the lists, edit the two arrays in private.display_name_allowed and run this file again.
-- Admin accounts are not checked when they rename themselves. Names that already exist are not touched.
-- Needs 202612070013_username_change.sql. Safe to run again.

create or replace function private.normalize_name(p_name text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(
    translate(
      lower(coalesce(p_name, '')),
      'أإآٱىة٠١٢٣٤٥٦٧٨٩013457@$',
      'اااايه' || 'oi2eas6t89' || 'oieast' || 'as'
    ),
    -- keep only a-z, 0-9 and the Arabic letters (without the tatweel stretch mark); everything else is dropped
    '[^a-z0-9\u0621-\u063f\u0641-\u064a]', '', 'g'
  )
$$;

create or replace function private.display_name_allowed(p_name text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  n text := private.normalize_name(p_name);
  w text;
  edge_words text[] := array[
    'admin', 'administrator', 'moderator', 'support', 'official', 'staff',
    'topten', 'top10', 'playtopten',
    'ادمن', 'الادارة', 'الدعم', 'توب تن', 'توب 10', 'توب١٠'
  ];
  exact_words text[] := array[
    'mod', 'owner', 'system', 'root', 'bot', 'null', 'undefined',
    'مدير', 'المدير', 'مشرف', 'المشرف', 'مالك', 'النظام'
  ];
begin
  if n = '' then return true; end if;
  foreach w in array edge_words loop
    w := private.normalize_name(w);
    if n = w or n like w || '%' or n like '%' || w then return false; end if;
  end loop;
  foreach w in array exact_words loop
    if n = private.normalize_name(w) then return false; end if;
  end loop;
  return true;
end $$;

revoke all on function private.normalize_name(text) from public, anon, authenticated;
revoke all on function private.display_name_allowed(text) from public, anon, authenticated;

-- The app asks this before sign-up so it can show a clear message.
create or replace function public.check_display_name(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.display_name_allowed(btrim(coalesce(p_name, '')))
$$;
revoke all on function public.check_display_name(text) from public, anon;
grant execute on function public.check_display_name(text) to authenticated;

-- Checks a name that arrives from the app by a route other than change_display_name (sign-up, guest upgrade).
create or replace function private.validate_display_name_value(p_name text)
returns void language plpgsql set search_path = '' as $$
begin
  if p_name is null or p_name = '' then return; end if;
  if char_length(p_name) > 20 then raise exception 'The name must be 2 to 20 characters.'; end if;
  if p_name ~ '[[:cntrl:]]' then raise exception 'The name has invalid characters.'; end if;
  if not private.display_name_allowed(p_name) then raise exception 'That name is not allowed.'; end if;
end $$;
revoke all on function private.validate_display_name_value(text) from public, anon, authenticated;

-- A name set while creating an account.
create or replace function private.validate_new_user_name()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.validate_display_name_value(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')));
  return new;
end $$;
revoke all on function private.validate_new_user_name() from public, anon, authenticated;

drop trigger if exists validate_new_user_name on auth.users;
create trigger validate_new_user_name
  before insert on auth.users
  for each row execute function private.validate_new_user_name();

-- The existing guard now also checks a first name that is set directly (for example when a guest becomes an account).
create or replace function private.protect_display_name()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  old_name text := coalesce(old.raw_user_meta_data ->> 'display_name', '');
  new_name text := coalesce(new.raw_user_meta_data ->> 'display_name', '');
  via_function boolean := coalesce(current_setting('private.name_change_ok', true), '') = 'on';
begin
  -- Setting a first name is fine; changing or removing an existing one needs the name change functions.
  if new_name is distinct from old_name and old_name <> '' and not via_function then
    raise exception 'Use the name change function.';
  end if;
  -- A name set directly is checked here; names set by change_display_name are checked there (admins are exempt).
  if new_name is distinct from old_name and not via_function then
    perform private.validate_display_name_value(btrim(new_name));
  end if;
  return new;
end $$;

-- Same function as before, plus the reserved names check (admins may use any name for themselves).
create or replace function public.change_display_name(p_name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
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
  if not private.is_admin() and not private.display_name_allowed(name_clean) then
    raise exception 'That name is not allowed.';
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
end $$;
revoke all on function public.change_display_name(text) from public, anon;
grant execute on function public.change_display_name(text) to authenticated;

-- To see which existing players have a name that the rule would now refuse (changes nothing):
--   select id, email, raw_user_meta_data ->> 'display_name' as name from auth.users
--   where not private.display_name_allowed(raw_user_meta_data ->> 'display_name');
