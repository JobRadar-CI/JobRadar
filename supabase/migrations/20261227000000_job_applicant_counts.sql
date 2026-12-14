-- Chantier 2 · "Candidat précoce": how many JobRadar users already prepared or sent an
-- application to each catalogue offer. Only counts leave the function, never who
-- applied (works with or without the external offers of chantier 1).
create or replace function public.job_applicant_counts(p_job_ids uuid[])
returns table (job_id uuid, applicants integer)
language sql
stable
security definer
set search_path = ''
as $$
  select a.job_id, count(*)::integer
  from public.applications a
  where (select auth.uid()) is not null
    and a.job_id = any (p_job_ids[1:100])
  group by a.job_id;
$$;
revoke all on function public.job_applicant_counts(uuid[]) from public, anon;
grant execute on function public.job_applicant_counts(uuid[]) to authenticated;
