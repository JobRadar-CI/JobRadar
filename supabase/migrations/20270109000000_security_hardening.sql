-- Phase 2: role checks, function privileges, jobs policies and missing indexes.

-- Back-office rights now require the two-step session level, in the database too.
create or replace function private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2' and exists (
    select 1 from public.profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin' and p.suspended_at is null
  );
$$;

create or replace function private.staff_role()
returns text
language sql stable security definer set search_path = ''
as $$
  select p.role from public.profiles p
  where p.user_id = (select auth.uid())
    and p.role in ('admin', 'moderator', 'support', 'viewer')
    and p.suspended_at is null
    and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2';
$$;

-- Trigger functions are never called directly.
revoke execute on function private.audit_announcement() from public, anon, authenticated;
revoke execute on function private.audit_payment_paid() from public, anon, authenticated;

-- rls_auto_enable() exists on some projects only (created outside migrations).
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- One permissive policy per action on jobs (same rules as before, joined with OR).
drop policy "jobs: admin (catalogue) or owner (private) can delete" on public.jobs;
drop policy "jobs: members delete drafts" on public.jobs;
drop policy "jobs: admin (catalogue) or owner (private) can insert" on public.jobs;
drop policy "jobs: members create drafts" on public.jobs;
drop policy "jobs: moderators (catalogue) or owner (private) can update" on public.jobs;
drop policy "jobs: members edit their offers" on public.jobs;

create policy "jobs: delete own, member draft or admin catalogue" on public.jobs
  for delete to authenticated using (
    (case when owner_id is null then (select private.is_admin())
          else owner_id = (select auth.uid()) end)
    or (company_id is not null
        and (select private.company_role(jobs.company_id)) is not null
        and status in ('draft', 'rejected'))
  );

create policy "jobs: insert own, member draft or admin catalogue" on public.jobs
  for insert to authenticated with check (
    (case when owner_id is null then (select private.is_admin())
          else owner_id = (select auth.uid())
               and source_id = (select s.id from public.job_sources s
                                where s.kind = 'user_shared'
                                  and s.name = 'Offres ajoutées par les utilisateurs')
     end)
    or (company_id is not null
        and (select private.company_role(jobs.company_id)) is not null
        and owner_id is null
        and source_id = (select s.id from public.job_sources s
                         where s.kind = 'recruiter' and s.name = 'Offres des recruteurs'))
  );

create policy "jobs: update own, member offer or moderator catalogue" on public.jobs
  for update to authenticated
  using (
    (case when owner_id is null then (select private.can_moderate())
          else owner_id = (select auth.uid()) end)
    or (company_id is not null and (select private.company_role(jobs.company_id)) is not null)
  )
  with check (
    (case when owner_id is null then (select private.can_moderate())
          else owner_id = (select auth.uid()) end)
    or (company_id is not null and (select private.company_role(jobs.company_id)) is not null)
  );

create index if not exists announcements_created_by_idx on public.announcements (created_by);
create index if not exists feature_flags_updated_by_idx on public.feature_flags (updated_by);
