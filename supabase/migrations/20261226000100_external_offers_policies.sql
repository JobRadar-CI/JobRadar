-- One policy per action on public.jobs (Supabase advisor: multiple permissive policies).
-- Same rules: admins write the catalogue, owners write their own private offers.
drop policy "jobs: admin can insert" on public.jobs;
drop policy "jobs: admin can update" on public.jobs;
drop policy "jobs: admin can delete" on public.jobs;
drop policy "jobs: owner can insert a private offer" on public.jobs;
drop policy "jobs: owner can update a private offer" on public.jobs;
drop policy "jobs: owner can delete a private offer" on public.jobs;

create policy "jobs: admin (catalogue) or owner (private) can insert" on public.jobs
  for insert to authenticated
  with check (
    case
      when owner_id is null then (select private.is_admin())
      else owner_id = (select auth.uid())
        and not demo_only
        and source_id = (select s.id from public.job_sources s
                         where s.kind = 'user_shared' and s.name = 'Offres ajoutées par les utilisateurs')
    end
  );
create policy "jobs: admin (catalogue) or owner (private) can update" on public.jobs
  for update to authenticated
  using (case when owner_id is null then (select private.is_admin()) else owner_id = (select auth.uid()) end)
  with check (case when owner_id is null then (select private.is_admin()) else owner_id = (select auth.uid()) end);
create policy "jobs: admin (catalogue) or owner (private) can delete" on public.jobs
  for delete to authenticated
  using (case when owner_id is null then (select private.is_admin()) else owner_id = (select auth.uid()) end);
