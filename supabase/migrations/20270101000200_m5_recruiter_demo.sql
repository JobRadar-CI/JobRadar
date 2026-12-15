-- M5 part 2: shared recruiter demo ("Visiter l'espace recruteur en démo").
--
-- A fictional company, flagged is_demo by the reset task (service role), with its offers
-- and fictional candidates. Like the candidate demo, none of it is ever shown to real
-- users: its offers are demo_only and its public page is hidden.

alter table public.companies add column is_demo boolean not null default false;

-- Only the reset task (service role) sets the flag.
create or replace function private.guard_company_demo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_demo is distinct from old.is_demo and current_user <> 'service_role' then
    raise exception 'protected company fields' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_company_demo() from public, anon, authenticated;
create trigger companies_guard_demo before update on public.companies
  for each row execute function private.guard_company_demo();

create or replace function private.block_company_demo_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_demo and current_user <> 'service_role' then
    raise exception 'protected company fields' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.block_company_demo_insert() from public, anon, authenticated;
create trigger companies_block_demo_insert before insert on public.companies
  for each row execute function private.block_company_demo_insert();

-- Offers of the demo company are demo offers.
create or replace function private.mark_demo_company_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.company_id is not null then
    new.demo_only := coalesce((select c.is_demo from public.companies c where c.id = new.company_id), false);
  end if;
  return new;
end;
$$;
revoke all on function private.mark_demo_company_job() from public, anon, authenticated;
-- Runs after jobs_prepare_recruiter (triggers fire in name order), which resets demo_only.
create trigger jobs_tag_demo_company before insert on public.jobs
  for each row execute function private.mark_demo_company_job();

-- The demo company and its offers stay out of public view.
drop policy "companies: anyone can read verified companies" on public.companies;
create policy "companies: anyone can read verified companies" on public.companies
  for select to anon
  using (status = 'verified' and not is_demo);
drop policy "companies: verified, members or admins can read" on public.companies;
create policy "companies: verified, members or admins can read" on public.companies
  for select to authenticated
  using (
    (status = 'verified' and (not is_demo or (select private.is_demo())))
    or (select private.company_role(id)) is not null
    or (select private.is_admin())
  );

drop policy "jobs: signed-in can read" on public.jobs;
create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated
  using (
    case
      when owner_id is not null then owner_id = (select auth.uid())
      when company_id is not null then
        (status = 'published' and (not demo_only or (select private.is_demo())))
        or (select private.company_role(company_id)) is not null
        or (select private.is_admin())
      else not demo_only or (select private.is_demo()) or (select private.is_admin())
    end
  );
drop policy "jobs: visitors read published company offers" on public.jobs;
create policy "jobs: visitors read published company offers" on public.jobs
  for select to anon
  using (company_id is not null and status = 'published' and expires_at > now() and not demo_only);

-- The reset task (service role) publishes the demo offers and files fictional
-- applications: the guards let it through, they still apply to everyone else.
create or replace function private.guard_recruiter_job()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_content boolean;
begin
  -- The reset task first: service_role has no access to the private schema.
  if current_user = 'service_role' then
    return new;
  end if;
  if old.company_id is null
     or coalesce(current_setting('jobradar.job_rpc', true), '') = 'on'
     or (select private.is_admin()) then
    return new;
  end if;
  if new.company_id is distinct from old.company_id
     or new.source_id is distinct from old.source_id
     or new.external_id is distinct from old.external_id
     or new.owner_id is distinct from old.owner_id
     or new.demo_only is distinct from old.demo_only
     or new.status is distinct from old.status
     or new.published_at is distinct from old.published_at
     or new.submitted_at is distinct from old.submitted_at
     or new.rejection_reason is distinct from old.rejection_reason
     or new.is_suspicious is distinct from old.is_suspicious
     or new.trust_score is distinct from old.trust_score
     or new.scam_signals is distinct from old.scam_signals
     or new.views_count is distinct from old.views_count
     or new.created_by is distinct from old.created_by
     or new.company is distinct from old.company then
    raise exception 'protected job fields' using errcode = '42501';
  end if;
  if old.status = 'closed' then
    raise exception 'job_closed' using errcode = 'P0001';
  end if;
  if new.expires_at is null or new.expires_at > now() + interval '61 days' then
    raise exception 'invalid deadline' using errcode = '22023';
  end if;
  v_content := (new.title, new.description, new.missions, new.requirements, new.city, new.contract_type,
                new.work_mode, new.salary_min, new.salary_max, new.apply_mode, new.apply_email,
                new.apply_url, new.questions)
    is distinct from
               (old.title, old.description, old.missions, old.requirements, old.city, old.contract_type,
                old.work_mode, old.salary_min, old.salary_max, old.apply_mode, old.apply_email,
                old.apply_url, old.questions);
  if v_content then
    if old.status in ('published', 'submitted') and private.job_asks_for_fees(new) then
      raise exception 'job_fees' using errcode = 'P0001';
    end if;
    if old.status = 'rejected' then
      new.status := 'draft';
      new.rejection_reason := null;
    elsif old.status = 'published' and not private.company_auto_publish(old.company_id) then
      -- A published offer that changes is checked again.
      new.status := 'submitted';
      new.submitted_at := now();
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.guard_application_mirror()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('jobradar.inbound_sync', true), '') = 'on'
     or current_user = 'service_role' then
    return new;
  end if;
  if new.channel is distinct from old.channel
    or new.recruiter_stage is distinct from old.recruiter_stage
    or new.recruiter_seen_at is distinct from old.recruiter_seen_at
    or new.interview_at is distinct from old.interview_at
    or new.interview_place is distinct from old.interview_place
    or new.shared_at is distinct from old.shared_at then
    raise exception 'recruiter fields are read-only' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.guard_application_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('jobradar.inbound_sync', true), '') <> 'on'
    and current_user <> 'service_role'
    and (new.channel <> 'self' or new.recruiter_stage is not null or new.shared_at is not null
      or new.recruiter_seen_at is not null or new.interview_at is not null) then
    raise exception 'recruiter fields are read-only' using errcode = '42501';
  end if;
  return new;
end;
$$;
