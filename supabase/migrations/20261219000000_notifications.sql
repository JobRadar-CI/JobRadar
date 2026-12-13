-- Lot 9: Web Push subscriptions, notification preferences and "already notified" markers
-- (CLAUDE.md §14). Notifications are sent by the cron route with the service role.

-- One row per browser/device that accepted notifications.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) between 20 and 200),
  auth text not null check (length(auth) between 8 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);
create trigger push_subscriptions_touch before update on public.push_subscriptions
  for each row execute function public.set_updated_at();
alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: own rows" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push_subscriptions: insert own" on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push_subscriptions: update own" on public.push_subscriptions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push_subscriptions: delete own" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- What the user wants to receive. Push only works after the browser permission;
-- e-mails are opt-in.
alter table public.profiles
  add column notify_new_jobs boolean not null default true,
  add column notify_reminders boolean not null default true,
  add column notify_email boolean not null default false;

-- A match is announced once; a reminder once per due date.
alter table public.job_matches add column notified_at timestamptz;
alter table public.applications add column reminded_at timestamptz;
create index job_matches_to_notify_idx on public.job_matches (score)
  where notified_at is null and dismissed_at is null;

-- Every hour from 07:15 to 20:15 UTC (same time in Abidjan): never at night.
select cron.schedule('notifications', '15 7-20 * * *',
  $$select private.call_app_cron('/api/cron/notifications')$$);

-- Registers this browser for the signed-in user. A browser belongs to one account at a
-- time: if another account used it before, the device moves to the current one.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if (select count(*) from public.push_subscriptions where user_id = v_uid) >= 10
     and not exists (select 1 from public.push_subscriptions where endpoint = p_endpoint) then
    raise exception 'too many devices' using errcode = '54000';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = v_uid, p256dh = excluded.p256dh, auth = excluded.auth, updated_at = now();
end;
$$;
revoke all on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
