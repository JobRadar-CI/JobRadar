-- M10 part 3 · Back-office: payment waiting list, compliance figures, notifications
-- figures, site announcement banner.

-- ───────────────────────── Waiting list ─────────────────────────
-- Admins only: who asked to be told when payments open. Name only, no phone or e-mail.
create or replace function public.admin_waitlist()
returns table (created_at timestamptz, plan text, operator text, full_name text, city text)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
  select w.created_at, w.plan, w.operator, p.full_name, p.city
  from public.payment_waitlist w
  left join public.profiles p on p.user_id = w.user_id
  where not coalesce(p.is_test, false)
  order by w.created_at desc
  limit 2000;
end;
$$;
revoke all on function public.admin_waitlist() from public, anon;
grant execute on function public.admin_waitlist() to authenticated;

-- ───────────────────────── Data exports ─────────────────────────
-- "Télécharger mes données" leaves an anonymous line (no actor), counted for the
-- compliance page.
create or replace function public.record_data_export()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  insert into public.audit_log (actor_id, action, target, meta)
  values (null, 'account.exported', null, '{}'::jsonb);
end;
$$;
revoke all on function public.record_data_export() from public, anon;
grant execute on function public.record_data_export() to authenticated;

-- ───────────────────────── Compliance and notifications ─────────────────────────
-- Admins only: counts, never a person.
create or replace function public.admin_compliance()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles where not is_test),
    'consent_ai', (select count(*) from public.profiles where not is_test and consent_ai_at is not null),
    'consent_visibility', (select count(*) from public.profiles where not is_test and consent_visibility),
    'deleted_30d', (select count(*) from public.audit_log
                    where action = 'account.deleted' and created_at > now() - interval '30 days'),
    'deleted_total', (select count(*) from public.audit_log where action = 'account.deleted'),
    'exported_30d', (select count(*) from public.audit_log
                     where action = 'account.exported' and created_at > now() - interval '30 days'),
    'cv_files', (select count(*) from storage.objects where bucket_id = 'cv'),
    'push_devices', (select count(*) from public.push_subscriptions),
    'push_users', (select count(distinct user_id) from public.push_subscriptions),
    'notify_new_jobs', (select count(*) from public.profiles where not is_test and notify_new_jobs),
    'notify_reminders', (select count(*) from public.profiles where not is_test and notify_reminders),
    'notify_email', (select count(*) from public.profiles where not is_test and notify_email),
    'matches_notified_7d', (select count(*) from public.job_matches
                            where notified_at > now() - interval '7 days'),
    'reminders_sent_7d', (select count(*) from public.applications
                          where reminded_at > now() - interval '7 days')
  );
end;
$$;
revoke all on function public.admin_compliance() from public, anon;
grant execute on function public.admin_compliance() to authenticated;

-- ───────────────────────── Announcement banner ─────────────────────────
-- A short message shown at the top of the site (maintenance, payments opening...).
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(btrim(message)) between 5 and 200),
  tone text not null default 'info' check (tone in ('info', 'warning')),
  link_href text check (link_href is null or link_href ~ '^/[A-Za-z0-9/_?=&%-]{0,200}$'),
  link_label text check (link_label is null or char_length(link_label) between 2 and 40),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check ((link_href is null) = (link_label is null))
);
create index announcements_live_idx on public.announcements (ends_at desc);
alter table public.announcements enable row level security;
create trigger announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

grant select on public.announcements to anon, authenticated;
grant insert (message, tone, link_href, link_label, starts_at, ends_at) on public.announcements to authenticated;
grant update (ends_at) on public.announcements to authenticated;

create policy "announcements: visitors read live ones" on public.announcements
  for select to anon
  using (starts_at <= now() and ends_at > now());
create policy "announcements: live ones, admins read all" on public.announcements
  for select to authenticated
  using ((starts_at <= now() and ends_at > now()) or (select private.is_admin()));
create policy "announcements: admins create" on public.announcements
  for insert to authenticated
  with check ((select private.is_admin()));
create policy "announcements: admins end" on public.announcements
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create or replace function private.audit_announcement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
  end if;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()),
          case when tg_op = 'INSERT' then 'announcement.created' else 'announcement.ended' end,
          new.id::text, jsonb_build_object('tone', new.tone));
  return new;
end;
$$;
-- Only on creation and when an admin ends it (not when an account deletion clears created_by).
create trigger announcements_audit before insert or update of ends_at on public.announcements
  for each row execute function private.audit_announcement();
