-- Problem reports from players (settings -> "report a problem").
-- A report has a type, a headline, an explanation, an optional contact email and an optional screenshot.
-- Everything goes through functions; the table cannot be read or written directly from the browser.
-- Screenshots live in a private storage bucket: players can only upload into their own folder, only admins can read.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('wrong_answer', 'bug', 'account', 'other')),
  title text not null check (char_length(title) between 1 and 100),
  message text not null check (char_length(message) between 1 and 1500),
  contact_email text check (char_length(contact_email) <= 200),
  screenshot_path text,
  page text check (char_length(page) <= 200),
  user_agent text check (char_length(user_agent) <= 300),
  author_name text check (char_length(author_name) <= 30),
  is_guest boolean not null default false,
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

create index if not exists reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;
revoke all on public.reports from public, anon, authenticated;

-- Creates a report for the signed-in player (guests included). A signed-in account's own email is used
-- automatically; a guest may give one. At most 5 reports a day per player. Returns the new id.
create or replace function public.create_report(
  p_kind text,
  p_title text,
  p_message text,
  p_contact_email text default null,
  p_screenshot_path text default null,
  p_page text default null,
  p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  account_email text;
  guest boolean;
  name_clean text;
  title_clean text := btrim(coalesce(p_title, ''));
  message_clean text := btrim(coalesce(p_message, ''));
  email_clean text := nullif(btrim(coalesce(p_contact_email, '')), '');
  new_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in is required.';
  end if;
  if p_kind not in ('wrong_answer', 'bug', 'account', 'other') then
    raise exception 'Unknown report type.';
  end if;
  if char_length(title_clean) < 1 or char_length(title_clean) > 100 then
    raise exception 'The headline must be 1 to 100 characters.';
  end if;
  if char_length(message_clean) < 1 or char_length(message_clean) > 1500 then
    raise exception 'The explanation must be 1 to 1500 characters.';
  end if;

  select u.email, coalesce(u.is_anonymous, false),
         nullif(left(btrim(coalesce(u.raw_user_meta_data ->> 'display_name', '')), 30), '')
  into account_email, guest, name_clean
  from auth.users u where u.id = current_user_id;

  if (select count(*) from public.reports r
      where r.user_id = current_user_id and r.created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Daily report limit reached.';
  end if;

  -- A real account always uses its own email; a guest may give one (optional).
  if not guest and account_email is not null and account_email <> '' then
    email_clean := account_email;
  elsif email_clean is not null and (char_length(email_clean) > 200 or position('@' in email_clean) < 2) then
    raise exception 'The email address is not valid.';
  end if;

  -- The screenshot must be one this player uploaded (their own folder).
  if p_screenshot_path is not null and left(p_screenshot_path, char_length(current_user_id::text) + 1) <> current_user_id::text || '/' then
    raise exception 'Invalid screenshot.';
  end if;

  insert into public.reports
    (user_id, kind, title, message, contact_email, screenshot_path, page, user_agent, author_name, is_guest)
  values
    (current_user_id, p_kind, title_clean, message_clean, email_clean, p_screenshot_path,
     left(p_page, 200), left(p_user_agent, 300), name_clean, guest)
  returning id into new_id;

  return new_id;
end;
$$;

revoke all on function public.create_report(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.create_report(text, text, text, text, text, text, text) to authenticated;

-- Admin: the reports of one status, newest first.
create or replace function public.admin_list_reports(p_status text default 'new')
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
      'id', r.id,
      'kind', r.kind,
      'title', r.title,
      'message', r.message,
      'contact_email', r.contact_email,
      'screenshot_path', r.screenshot_path,
      'page', r.page,
      'user_agent', r.user_agent,
      'author_name', r.author_name,
      'is_guest', r.is_guest,
      'user_id', r.user_id,
      'status', r.status,
      'created_at', r.created_at
    ) order by r.created_at desc)
    from public.reports r
    where r.status = p_status
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_set_report_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'Not allowed.'; end if;
  if p_status not in ('new', 'done') then raise exception 'Unknown status.'; end if;

  update public.reports
  set status = p_status, handled_at = case when p_status = 'done' then now() else null end
  where id = p_id;
  if not found then raise exception 'Report not found.'; end if;
end;
$$;

revoke all on function public.admin_list_reports(text) from public, anon;
revoke all on function public.admin_set_report_status(uuid, text) from public, anon;
grant execute on function public.admin_list_reports(text) to authenticated;
grant execute on function public.admin_set_report_status(uuid, text) to authenticated;

-- Screenshot storage: private bucket, images up to 3 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-screenshots', 'report-screenshots', false, 3145728, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "Players upload their own report screenshots" on storage.objects;
create policy "Players upload their own report screenshots"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'report-screenshots' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Admins read report screenshots" on storage.objects;
create policy "Admins read report screenshots"
  on storage.objects for select to authenticated
  using (bucket_id = 'report-screenshots' and public.is_admin());
