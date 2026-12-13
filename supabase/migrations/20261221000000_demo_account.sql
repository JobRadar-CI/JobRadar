-- Shared demo account ("Visiter en démo"): one account, filled with fictional data,
-- open to anyone without e-mail, reset every night. Locked down in the database so a
-- visitor cannot upload a real CV, pay, register a device or delete the account, and
-- its fictional offers are never shown to real users.

-- ───────────────────────── Demo flag ─────────────────────────
-- Set only by the service role (reset task). Not in the columns users may update.
alter table public.profiles add column is_demo boolean not null default false;
create unique index profiles_single_demo_idx on public.profiles (is_demo) where is_demo;

create or replace function private.is_demo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_demo from public.profiles p where p.user_id = (select auth.uid())),
    false
  );
$$;
revoke all on function private.is_demo() from public, anon;
grant execute on function private.is_demo() to authenticated;

create or replace function private.is_demo_user(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_demo from public.profiles p where p.user_id = p_user_id), false);
$$;
revoke all on function private.is_demo_user(uuid) from public, anon, authenticated;

-- ───────────────────────── What the demo account cannot do ─────────────────────────
create or replace function private.block_demo_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select private.is_demo_user(new.user_id)) then
    raise exception 'not available in the demo account' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.block_demo_account() from public, anon, authenticated;

-- No payment, no notification device for the shared account.
create trigger payments_block_demo before insert on public.payments
  for each row execute function private.block_demo_account();
create trigger push_subscriptions_block_demo before insert or update on public.push_subscriptions
  for each row execute function private.block_demo_account();

-- No real CV file: the demo CV is fictional text. Re-create the upload policy.
drop policy "cv: owner can upload" on storage.objects;
create policy "cv: owner can upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cv'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not (select private.is_demo())
  );

-- The shared account cannot be deleted by a visitor.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if (select private.is_demo_user(uid)) then
    raise exception 'not available in the demo account' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
  insert into public.audit_log (actor_id, action, target, meta)
  values (null, 'account.deleted', null, '{}'::jsonb);
end;
$$;

-- ───────────────────────── Demo-only offers ─────────────────────────
-- In production, the fictional offers shown to the demo account are marked demo_only:
-- invisible to everyone else and never recommended to a real user.
alter table public.jobs add column demo_only boolean not null default false;

drop policy "jobs: signed-in can read" on public.jobs;
create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated
  using (not demo_only or (select private.is_demo()) or (select private.is_admin()));

create or replace function public.match_jobs(
  p_user_id uuid,
  p_limit integer default 50,
  p_job_ids uuid[] default null
)
returns table (job_id uuid, similarity double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select j.id,
         1 - (j.embedding operator(extensions.<=>) p.embedding)
  from public.profiles p
  join public.jobs j on j.embedding is not null
  where p.user_id = p_user_id
    and p.embedding is not null
    and j.expires_at > now()
    and (not j.demo_only or p.is_demo)
    and (p_job_ids is null or j.id = any (p_job_ids))
    and (p_job_ids is not null or not j.is_suspicious)
  order by j.embedding operator(extensions.<=>) p.embedding
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

-- ───────────────────────── Nightly reset ─────────────────────────
-- 01:30 UTC, before the nightly matching (02:00). Password re-set every hour, in case
-- a visitor changed it.
select cron.schedule('demo-reset', '30 1 * * *', $$select private.call_app_cron('/api/cron/demo?mode=full')$$);
select cron.schedule('demo-password', '45 * * * *', $$select private.call_app_cron('/api/cron/demo?mode=password')$$);
