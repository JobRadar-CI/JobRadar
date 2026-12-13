-- Move the admin check out of the exposed API schema (advisor 0029), record AI consent at sign-up,
-- and let a signed-in user delete their own account.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Re-point every policy to private.is_admin().
drop policy "profiles: owner or admin can read" on public.profiles;
create policy "profiles: owner or admin can read" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy "job_sources: admin can insert" on public.job_sources;
drop policy "job_sources: admin can update" on public.job_sources;
drop policy "job_sources: admin can delete" on public.job_sources;
create policy "job_sources: admin can insert" on public.job_sources
  for insert to authenticated with check ((select private.is_admin()));
create policy "job_sources: admin can update" on public.job_sources
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "job_sources: admin can delete" on public.job_sources
  for delete to authenticated using ((select private.is_admin()));

drop policy "jobs: admin can insert" on public.jobs;
drop policy "jobs: admin can update" on public.jobs;
drop policy "jobs: admin can delete" on public.jobs;
create policy "jobs: admin can insert" on public.jobs
  for insert to authenticated with check ((select private.is_admin()));
create policy "jobs: admin can update" on public.jobs
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "jobs: admin can delete" on public.jobs
  for delete to authenticated using ((select private.is_admin()));

drop policy "plans: anyone can read active plans" on public.plans;
drop policy "plans: admin can update" on public.plans;
create policy "plans: anyone can read active plans" on public.plans
  for select to anon, authenticated using (active);
create policy "plans: admin can read all plans" on public.plans
  for select to authenticated using ((select private.is_admin()));
create policy "plans: admin can update" on public.plans
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy "audit_log: admin can read" on public.audit_log;
create policy "audit_log: admin can read" on public.audit_log
  for select to authenticated using ((select private.is_admin()));

drop function public.is_admin();

-- Sign-up records the explicit AI-analysis consent (§8) given on the sign-up form.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, full_name, phone, consent_ai_at)
  values (
    new.id,
    nullif(left(new.raw_user_meta_data ->> 'full_name', 120), ''),
    case when new.phone is not null and new.phone <> '' then '+' || ltrim(new.phone, '+') end,
    case when (new.raw_user_meta_data ->> 'consent_ai') = 'true' then now() end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Account deletion (§7): removes the auth user; every personal row cascades.
-- CV files are removed by the app (Storage API) before this call.
-- Callable by signed-in users on purpose: it only ever deletes the caller.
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
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
