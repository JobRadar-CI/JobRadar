-- M5 · part 1 · Recruiter offers: drafts, submission, moderation and publication.
-- A recruiter offer is a row of public.jobs linked to a company. Only its members see
-- it until it is published; the catalogue, the matching and visitors see published
-- offers only. Status changes go through the functions below, never the client.

-- ───────────────────────── Columns ─────────────────────────
alter table public.job_sources drop constraint job_sources_kind_check;
alter table public.job_sources add constraint job_sources_kind_check
  check (kind in ('api', 'manual', 'user_shared', 'recruiter'));
insert into public.job_sources (name, kind)
values ('Offres des recruteurs', 'recruiter')
on conflict (name) do nothing;

alter table public.jobs
  add column company_id uuid references public.companies (id) on delete cascade,
  add column status text not null default 'published'
    check (status in ('draft', 'submitted', 'published', 'rejected', 'closed')),
  add column rejection_reason text check (char_length(rejection_reason) <= 500),
  add column apply_mode text check (apply_mode in ('jobradar', 'email', 'link')),
  add column apply_email text check (apply_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(apply_email) <= 200),
  add column work_mode text check (work_mode in ('on_site', 'hybrid', 'remote')),
  add column missions text check (char_length(missions) <= 3000),
  add column requirements text check (char_length(requirements) <= 3000),
  add column questions jsonb not null default '[]'
    check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 3),
  add column views_count integer not null default 0 check (views_count >= 0),
  add column submitted_at timestamptz,
  add column created_by uuid references auth.users (id) on delete set null,
  add constraint jobs_company_fields check (
    company_id is not null
    or (status = 'published' and apply_mode is null and apply_email is null and questions = '[]'::jsonb)
  ),
  add constraint jobs_company_not_private check (company_id is null or owner_id is null);
create index jobs_company_idx on public.jobs (company_id, created_at desc) where company_id is not null;
create index jobs_submitted_idx on public.jobs (submitted_at) where status = 'submitted';
create index jobs_created_by_idx on public.jobs (created_by);

alter table public.companies add column last_job_rejected_at timestamptz;

-- Owner-tunable rules (admins only).
create table public.app_settings (
  key text primary key check (key ~ '^[a-z_]{3,60}$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy "app_settings: admins can read" on public.app_settings
  for select to authenticated using ((select private.is_admin()));
create policy "app_settings: admins can update" on public.app_settings
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();
-- A verified company with no offer rejected in the last 90 days publishes directly.
insert into public.app_settings (key, value) values ('recruiter_auto_publish', 'true')
on conflict (key) do nothing;

-- ───────────────────────── Helpers ─────────────────────────
-- Same rule as lib/jobs/enrich.ts (SCAM_SIGNALS.fees): asking candidates for money.
create or replace function private.asks_for_fees(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(translate(coalesce(p_text, ''),
      'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçÑñŸÿ’',
      'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYy''')) ~
    ('frais (de |d''|d )?(dossier|inscription|formation|candidature|visite medicale|badge|tenue)'
     || '|payer avant|a payer|envoye[rz]? .{0,30}(fcfa|f\y|mobile money|orange money|wave|mtn|moov)'
     || '|versement de|caution de [0-9]');
$$;

create or replace function private.job_asks_for_fees(j public.jobs)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select private.asks_for_fees(concat_ws(E'\n', j.title, j.description, j.missions, j.requirements,
    j.apply_url, (select string_agg(q, E'\n') from jsonb_array_elements_text(j.questions) q)));
$$;

create or replace function private.company_auto_publish(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (s.value)::text = 'true' from public.app_settings s where s.key = 'recruiter_auto_publish'), false)
    and exists (
      select 1 from public.companies c
      where c.id = p_company_id and c.status = 'verified'
        and (c.last_job_rejected_at is null or c.last_job_rejected_at < now() - interval '90 days')
    );
$$;
revoke all on function private.company_auto_publish(uuid) from public, anon;
-- Called by the update guard, which runs as the signed-in user.
grant execute on function private.company_auto_publish(uuid) to authenticated;

-- ───────────────────────── Guards ─────────────────────────
create or replace function private.prepare_recruiter_job()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.company_id is null then
    return new;
  end if;
  new.external_id := 'rec-' || new.id::text;
  new.company := (select c.name from public.companies c where c.id = new.company_id);
  new.created_by := (select auth.uid());
  new.status := 'draft';
  new.published_at := null;
  new.submitted_at := null;
  new.rejection_reason := null;
  new.is_suspicious := false;
  new.trust_score := 50;
  new.scam_signals := '{}';
  new.views_count := 0;
  new.demo_only := false;
  new.country := 'CI';
  new.currency := 'XOF';
  if new.expires_at is null or new.expires_at > now() + interval '60 days' then
    new.expires_at := now() + interval '30 days';
  end if;
  return new;
end;
$$;
create trigger jobs_prepare_recruiter before insert on public.jobs
  for each row execute function private.prepare_recruiter_job();

create or replace function private.guard_recruiter_job()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_content boolean;
begin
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
create trigger jobs_guard_recruiter before update on public.jobs
  for each row execute function private.guard_recruiter_job();

-- Keeps the offers' company name in step with the company.
create or replace function private.sync_company_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    perform set_config('jobradar.job_rpc', 'on', true);
    update public.jobs set company = new.name where company_id = new.id;
    perform set_config('jobradar.job_rpc', 'off', true);
  end if;
  return null;
end;
$$;
revoke all on function private.sync_company_name() from public, anon, authenticated;
create trigger companies_sync_job_name after update on public.companies
  for each row execute function private.sync_company_name();

-- ───────────────────────── Policies ─────────────────────────
drop policy "jobs: signed-in can read" on public.jobs;
create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated
  using (
    case
      when owner_id is not null then owner_id = (select auth.uid())
      when company_id is not null then
        status = 'published'
        or (select private.company_role(company_id)) is not null
        or (select private.is_admin())
      else not demo_only or (select private.is_demo()) or (select private.is_admin())
    end
  );
-- Visitors: published offers of companies, for the public company page.
create policy "jobs: visitors read published company offers" on public.jobs
  for select to anon
  using (company_id is not null and status = 'published' and expires_at > now());
grant select (id, title, company, city, contract_type, work_mode, salary_min, salary_max, currency,
  published_at, expires_at, company_id, status) on public.jobs to anon;

create policy "jobs: members create drafts" on public.jobs
  for insert to authenticated
  with check (
    company_id is not null
    and (select private.company_role(company_id)) is not null
    and owner_id is null
    and source_id = (select s.id from public.job_sources s where s.kind = 'recruiter' and s.name = 'Offres des recruteurs')
  );
create policy "jobs: members edit their offers" on public.jobs
  for update to authenticated
  using (company_id is not null and (select private.company_role(company_id)) is not null)
  with check (company_id is not null and (select private.company_role(company_id)) is not null);
create policy "jobs: members delete drafts" on public.jobs
  for delete to authenticated
  using (
    company_id is not null
    and (select private.company_role(company_id)) is not null
    and status in ('draft', 'rejected')
  );

-- ───────────────────────── Functions ─────────────────────────
-- Submits a draft. Publishes it at once when the company may (see company_auto_publish).
create or replace function public.submit_job(p_job_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.jobs%rowtype;
  v_status text;
begin
  select * into j from public.jobs where id = p_job_id for update;
  if j.id is null or j.company_id is null or (select private.company_role(j.company_id)) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if j.status not in ('draft', 'rejected', 'submitted') then
    raise exception 'invalid status' using errcode = 'P0001';
  end if;
  if char_length(btrim(j.title)) < 3 or char_length(coalesce(j.description, '')) < 50 then
    raise exception 'job_incomplete' using errcode = 'P0001';
  end if;
  if private.job_asks_for_fees(j) then
    raise exception 'job_fees' using errcode = 'P0001';
  end if;
  v_status := case when private.company_auto_publish(j.company_id) then 'published' else 'submitted' end;
  perform set_config('jobradar.job_rpc', 'on', true);
  update public.jobs
  set status = v_status,
      submitted_at = now(),
      rejection_reason = null,
      published_at = case when v_status = 'published' then now() end,
      expires_at = case
        when v_status = 'published' and (expires_at is null or expires_at < now() + interval '3 days')
          then now() + interval '30 days'
        else expires_at end,
      trust_score = case when v_status = 'published' then 90 else trust_score end
  where id = p_job_id;
  perform set_config('jobradar.job_rpc', 'off', true);
  return v_status;
end;
$$;
revoke all on function public.submit_job(uuid) from public, anon;
grant execute on function public.submit_job(uuid) to authenticated;

-- Closes a published offer (it leaves the catalogue) or extends it.
create or replace function public.recruiter_job_action(p_job_id uuid, p_action text, p_days integer default 15)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.jobs%rowtype;
begin
  select * into j from public.jobs where id = p_job_id for update;
  if j.id is null or j.company_id is null or (select private.company_role(j.company_id)) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform set_config('jobradar.job_rpc', 'on', true);
  if p_action = 'close' and j.status in ('published', 'submitted') then
    update public.jobs set status = 'closed', expires_at = least(expires_at, now()) where id = p_job_id;
  elsif p_action = 'withdraw' and j.status = 'submitted' then
    update public.jobs set status = 'draft', submitted_at = null where id = p_job_id;
  elsif p_action = 'extend' and j.status = 'published' and p_days between 7 and 30 then
    update public.jobs
    set expires_at = least(greatest(expires_at, now()) + make_interval(days => p_days), now() + interval '60 days')
    where id = p_job_id;
  else
    raise exception 'invalid action' using errcode = '22023';
  end if;
  perform set_config('jobradar.job_rpc', 'off', true);
end;
$$;
revoke all on function public.recruiter_job_action(uuid, text, integer) from public, anon;
grant execute on function public.recruiter_job_action(uuid, text, integer) to authenticated;

-- Admin decision on a submitted offer, written to the audit log.
create or replace function public.admin_set_job_status(p_job_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.jobs%rowtype;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  select * into j from public.jobs where id = p_job_id and company_id is not null for update;
  if j.id is null then
    raise exception 'job not found' using errcode = 'P0002';
  end if;
  if p_status = 'published' then
    if not exists (select 1 from public.companies c where c.id = j.company_id and c.status = 'verified') then
      raise exception 'company_not_verified' using errcode = 'P0001';
    end if;
    if private.job_asks_for_fees(j) then
      raise exception 'job_fees' using errcode = 'P0001';
    end if;
    perform set_config('jobradar.job_rpc', 'on', true);
    update public.jobs
    set status = 'published', published_at = now(), rejection_reason = null, trust_score = 90,
        expires_at = case when expires_at is null or expires_at < now() + interval '3 days'
                          then now() + interval '30 days' else expires_at end
    where id = p_job_id;
  elsif p_status = 'rejected' then
    if char_length(btrim(coalesce(p_reason, ''))) < 3 then
      raise exception 'reason required' using errcode = '22023';
    end if;
    perform set_config('jobradar.job_rpc', 'on', true);
    update public.jobs set status = 'rejected', rejection_reason = left(btrim(p_reason), 500), published_at = null
    where id = p_job_id;
    update public.companies set last_job_rejected_at = now() where id = j.company_id;
  else
    raise exception 'invalid status' using errcode = '22023';
  end if;
  perform set_config('jobradar.job_rpc', 'off', true);
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), 'job.' || p_status, p_job_id::text,
          jsonb_build_object('reason', left(coalesce(p_reason, ''), 200)));
end;
$$;
revoke all on function public.admin_set_job_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_job_status(uuid, text, text) to authenticated;

-- One view of a published company offer, by someone outside the company.
create or replace function public.record_job_view(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_company uuid;
begin
  select company_id into v_company from public.jobs
  where id = p_job_id and company_id is not null and status = 'published';
  if v_company is null or (select private.company_role(v_company)) is not null then
    return;
  end if;
  perform set_config('jobradar.job_rpc', 'on', true);
  update public.jobs set views_count = views_count + 1 where id = p_job_id;
  perform set_config('jobradar.job_rpc', 'off', true);
end;
$$;
revoke all on function public.record_job_view(uuid) from public, anon;
grant execute on function public.record_job_view(uuid) to authenticated;

-- Matching: unpublished offers are never recommended nor scored.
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
    and j.status = 'published'
    and (not j.demo_only or p.is_demo)
    and (j.owner_id is null or (p_job_ids is not null and j.owner_id = p_user_id))
    and (p_job_ids is null or j.id = any (p_job_ids))
    and (p_job_ids is not null or not j.is_suspicious)
  order by j.embedding operator(extensions.<=>) p.embedding
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;
