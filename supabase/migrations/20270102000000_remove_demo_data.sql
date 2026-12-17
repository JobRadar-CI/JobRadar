-- Demo mode abandoned on 17/12/2026 (responsible's approval): no shared demo account,
-- no fictional company, no demo-only offers anywhere.
--
-- Step 1 (this file): stop the reset tasks and delete the demo data.
-- Step 2 (a later migration): drop is_demo / demo_only and the functions, triggers and
-- policy clauses that read them, once no deployed code selects those columns.

-- ───────────────────────── Reset tasks ─────────────────────────
do $$
begin
  if exists (select 1 from cron.job where jobname = 'demo-reset') then
    perform cron.unschedule('demo-reset');
  end if;
  if exists (select 1 from cron.job where jobname = 'demo-password') then
    perform cron.unschedule('demo-password');
  end if;
end;
$$;

-- ───────────────────────── Demo data ─────────────────────────
do $$
declare
  v_jobs integer;
  v_users integer;
  v_companies integer;
begin
  -- Offers shown only to the demo accounts, and every offer of a demo company.
  delete from public.jobs j
  where j.demo_only
     or j.company_id in (select c.id from public.companies c where c.is_demo);
  get diagnostics v_jobs = row_count;

  -- The shared candidate account and the members of the demo company.
  -- Every personal row cascades from auth.users (CLAUDE.md §7).
  delete from auth.users u
  where u.id in (select p.user_id from public.profiles p where p.is_demo)
     or u.id in (
       select m.user_id
       from public.company_members m
       join public.companies c on c.id = m.company_id
       where c.is_demo
     );
  get diagnostics v_users = row_count;

  -- The fictional company (members, invitations and applications cascade).
  delete from public.companies c where c.is_demo;
  get diagnostics v_companies = row_count;

  insert into public.audit_log (actor_id, action, target, meta)
  values (
    null,
    'demo.removed',
    null,
    jsonb_build_object('jobs', v_jobs, 'accounts', v_users, 'companies', v_companies)
  );
end;
$$;
