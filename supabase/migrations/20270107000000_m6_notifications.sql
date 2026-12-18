-- M6 · Notification centre: every push, reminder and recruiter message also leaves an
-- entry the user can read later in /notifications (read / unread, grouped by day).
-- Rows are written by the cron route (service role) and by security-definer triggers;
-- users can only read them, mark them read and delete them.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'new_job', 'reminder', 'recruiter_message', 'pass_expiry', 'cv_viewed',
    'weekly_digest', 'alert'
  )),
  title text not null check (char_length(title) between 1 and 200),
  body text check (body is null or char_length(body) <= 500),
  -- In-app path only ("/offres/…"), never an outside address.
  url text check (url is null or (url ~ '^/[^/\\]' and char_length(url) <= 300)),
  -- Same key, same user: one row only (a reminder per due date, one digest per week…).
  dedupe_key text check (dedupe_key is null or char_length(dedupe_key) <= 200),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
create trigger notifications_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();
alter table public.notifications enable row level security;

create policy "notifications: own rows" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: mark own read" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: delete own" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));
-- Only read_at can change from the app; the text stays what the server wrote.
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- A recruiter's message reaches the candidate's notification centre.
create or replace function private.notify_recruiter_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_candidate uuid;
  v_application uuid;
  v_company text;
begin
  select ia.candidate_id, ia.application_id, c.name
    into v_candidate, v_application, v_company
    from public.inbound_applications ia
    join public.companies c on c.id = ia.company_id
    where ia.id = new.inbound_id;
  if v_candidate is null then
    return new;
  end if;
  insert into public.notifications (user_id, kind, title, body, url, dedupe_key)
  values (
    v_candidate, 'recruiter_message',
    coalesce(v_company, 'Un recruteur') || ' t’a écrit',
    left(new.body, 160),
    '/candidatures/' || v_application,
    'recruiter_message:' || new.id
  )
  on conflict (user_id, dedupe_key) do nothing;
  return new;
end;
$$;
revoke all on function private.notify_recruiter_message() from public;
create trigger recruiter_messages_notify after insert on public.recruiter_messages
  for each row execute function private.notify_recruiter_message();

-- A CV opened through its share link: the owner hears it, at most once a day per CV.
-- shared_cv becomes volatile because it now writes that notice.
create or replace function public.shared_cv(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  doc record;
  cv jsonb;
begin
  if p_token is null or char_length(p_token) < 32 then
    return jsonb_build_object('status', 'expired');
  end if;
  select id, user_id, structured, template, style, section_order, hidden_sections,
         share_hide_contact, share_expires_at
    into doc
    from public.cv_documents
    where share_token = p_token;
  if not found or doc.share_expires_at is null or doc.share_expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  -- The owner looking at their own link is not a visit.
  if doc.user_id is distinct from (select auth.uid()) then
    insert into public.notifications (user_id, kind, title, body, url, dedupe_key)
    values (
      doc.user_id, 'cv_viewed', 'Ton CV a été consulté',
      'Quelqu’un a ouvert ton CV avec le lien de partage.',
      '/profil/cv/partage',
      'cv_viewed:' || doc.id || ':' || to_char(now() at time zone 'UTC', 'YYYY-MM-DD')
    )
    on conflict (user_id, dedupe_key) do nothing;
  end if;
  cv := coalesce(doc.structured, '{}'::jsonb);
  if doc.share_hide_contact and cv ? 'identity' then
    cv := jsonb_set(cv, '{identity}',
      (cv -> 'identity') || jsonb_build_object('email', null, 'phone', null));
  end if;
  return jsonb_build_object(
    'status', 'ok',
    'cv', cv,
    'template', doc.template,
    'style', doc.style - 'photo',
    'section_order', to_jsonb(doc.section_order),
    'hidden_sections', to_jsonb(doc.hidden_sections),
    'expires_at', doc.share_expires_at
  );
end;
$$;
revoke all on function public.shared_cv(text) from public;
grant execute on function public.shared_cv(text) to anon, authenticated;

-- Pass ending soon (J-2) is announced once per subscription.
alter table public.subscriptions add column expiry_notified_at timestamptz;
