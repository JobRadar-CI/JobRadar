-- Demo mode abandoned on 17/12/2026, step 2: no deployed code reads the demo flags any
-- more (PR #41, #44). Removes the demo triggers, functions, policy clauses and columns.
-- Functions are re-created from their latest definition, minus the demo checks.

-- ───────────────────────── Triggers and helpers ─────────────────────────
drop trigger if exists payments_block_demo on public.payments;
drop trigger if exists push_subscriptions_block_demo on public.push_subscriptions;
drop trigger if exists payment_waitlist_block_demo on public.payment_waitlist;
drop trigger if exists companies_guard_demo on public.companies;
drop trigger if exists companies_block_demo_insert on public.companies;
drop trigger if exists jobs_tag_demo_company on public.jobs;
drop function if exists private.block_demo_account();
drop function if exists private.guard_company_demo();
drop function if exists private.block_company_demo_insert();
drop function if exists private.mark_demo_company_job();
drop function if exists public.demo_settle_payment(text, text);

-- ───────────────────────── Policies without demo clauses ─────────────────────────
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
      else true
    end
  );
drop policy "jobs: visitors read published company offers" on public.jobs;
create policy "jobs: visitors read published company offers" on public.jobs
  for select to anon
  using (company_id is not null and status = 'published' and expires_at > now());
drop policy "jobs: admin (catalogue) or owner (private) can insert" on public.jobs;
create policy "jobs: admin (catalogue) or owner (private) can insert" on public.jobs
  for insert to authenticated
  with check (
    case
      when owner_id is null then (select private.is_admin())
      else owner_id = (select auth.uid())
        and source_id = (select s.id from public.job_sources s
                         where s.kind = 'user_shared' and s.name = 'Offres ajoutées par les utilisateurs')
    end
  );

drop policy "companies: anyone can read verified companies" on public.companies;
create policy "companies: anyone can read verified companies" on public.companies
  for select to anon
  using (status = 'verified');
drop policy "companies: verified, members or admins can read" on public.companies;
create policy "companies: verified, members or admins can read" on public.companies
  for select to authenticated
  using (
    status = 'verified'
    or (select private.company_role(id)) is not null
    or (select private.is_admin())
  );

drop policy "cv: owner can upload" on storage.objects;
create policy "cv: owner can upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cv'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ───────────────────────── Functions without demo checks ─────────────────────────
create or replace function public.register_company(
  p_name text,
  p_sector text,
  p_size text,
  p_city text,
  p_website text,
  p_rccm text,
  p_full_name text,
  p_phone text,
  p_job_title text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
  v_base text;
  v_slug text;
  v_n integer := 1;
  v_company uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select p.role into v_role from public.profiles p where p.user_id = v_uid;
  if v_role is null or v_role = 'admin' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.company_members m where m.user_id = v_uid) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;
  if v_role = 'candidate' and (
       exists (select 1 from public.cv_documents c where c.user_id = v_uid)
       or exists (select 1 from public.applications a where a.user_id = v_uid)) then
    raise exception 'candidate_account' using errcode = 'P0001';
  end if;
  if p_phone is not null and p_phone !~ '^\+225\d{10}$' then
    raise exception 'invalid phone' using errcode = '22023';
  end if;

  v_base := left(nullif(private.slugify(p_name), ''), 70);
  if v_base is null then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  v_slug := v_base;
  while exists (select 1 from public.companies c where c.slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.companies (name, slug, sector, size, city, website, rccm, created_by)
  values (btrim(p_name), v_slug, nullif(btrim(p_sector), ''), nullif(p_size, ''),
          nullif(btrim(p_city), ''), nullif(btrim(p_website), ''), nullif(btrim(p_rccm), ''), v_uid)
  returning id into v_company;
  insert into public.company_members (company_id, user_id, role, job_title)
  values (v_company, v_uid, 'owner', nullif(btrim(p_job_title), ''));
  update public.profiles
  set role = 'recruiter',
      full_name = coalesce(nullif(btrim(p_full_name), ''), full_name),
      phone = coalesce(p_phone, phone)
  where user_id = v_uid;
  return v_slug;
end;
$$;

create or replace function public.accept_company_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_inv public.company_invitations%rowtype;
  v_role text;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_uid;
  select * into v_inv from public.company_invitations i
  where i.token = p_token and i.accepted_at is null and i.expires_at > now()
  for update;
  if v_inv.id is null or lower(v_inv.email) <> v_email then
    raise exception 'invalid_invitation' using errcode = 'P0001';
  end if;
  select p.role into v_role from public.profiles p where p.user_id = v_uid;
  if v_role = 'admin'
     or exists (select 1 from public.company_members m where m.user_id = v_uid)
     or (v_role = 'candidate' and (
       exists (select 1 from public.cv_documents c where c.user_id = v_uid)
       or exists (select 1 from public.applications a where a.user_id = v_uid))) then
    raise exception 'candidate_account' using errcode = 'P0001';
  end if;
  insert into public.company_members (company_id, user_id, role)
  values (v_inv.company_id, v_uid, v_inv.role);
  update public.company_invitations set accepted_at = now() where id = v_inv.id;
  update public.profiles set role = 'recruiter' where user_id = v_uid;
  return v_inv.company_id;
end;
$$;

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
  new.country := 'CI';
  new.currency := 'XOF';
  if new.expires_at is null or new.expires_at > now() + interval '60 days' then
    new.expires_at := now() + interval '30 days';
  end if;
  return new;
end;
$$;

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
    and (j.owner_id is null or (p_job_ids is not null and j.owner_id = p_user_id))
    and (p_job_ids is null or j.id = any (p_job_ids))
    and (p_job_ids is not null or not j.is_suspicious)
  order by j.embedding operator(extensions.<=>) p.embedding
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

create or replace function public.apply_via_jobradar(p_job_id uuid, p_answers text[] default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_job public.jobs;
  v_profile public.profiles;
  v_cv public.cv_documents;
  v_app public.applications;
  v_questions jsonb;
  v_answers jsonb := '[]'::jsonb;
  v_email text;
  v_inbound uuid;
  i integer;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into v_job from public.jobs where id = p_job_id;
  if v_job.id is null or v_job.company_id is null or v_job.status <> 'published'
    or v_job.expires_at <= now() or v_job.apply_mode <> 'jobradar' then
    raise exception 'job_not_open';
  end if;
  select * into v_profile from public.profiles where user_id = v_uid;
  if v_profile.id is null or v_profile.role <> 'candidate' then
    raise exception 'candidates_only' using errcode = '42501';
  end if;
  if exists (select 1 from public.company_members m where m.company_id = v_job.company_id and m.user_id = v_uid) then
    raise exception 'candidates_only' using errcode = '42501';
  end if;

  v_questions := coalesce(v_job.questions, '[]'::jsonb);
  if coalesce(array_length(p_answers, 1), 0) <> jsonb_array_length(v_questions) then
    raise exception 'answers_invalid';
  end if;
  for i in 1 .. jsonb_array_length(v_questions) loop
    if char_length(btrim(p_answers[i])) not between 1 and 1000 then
      raise exception 'answers_invalid';
    end if;
    v_answers := v_answers || jsonb_build_array(
      jsonb_build_object('question', v_questions ->> (i - 1), 'answer', btrim(p_answers[i])));
  end loop;

  -- The CV adapted to this offer, else the improved one, else an analysed original.
  select * into v_cv from public.cv_documents c
  where c.user_id = v_uid and c.structured is not null
    and ((c.kind = 'tailored' and c.job_id = p_job_id) or c.kind = 'improved'
      or (c.kind = 'original' and c.analysis is not null))
  order by case c.kind when 'tailored' then 0 when 'improved' then 1 else 2 end, c.updated_at desc
  limit 1;
  if v_cv.id is null then
    raise exception 'no_cv';
  end if;

  select email into v_email from auth.users where id = v_uid;

  perform set_config('jobradar.inbound_sync', 'on', true);
  insert into public.applications (user_id, job_id, status)
  values (v_uid, p_job_id, 'prepared')
  on conflict (user_id, job_id) do nothing;
  select * into v_app from public.applications where user_id = v_uid and job_id = p_job_id;
  if exists (select 1 from public.inbound_applications where application_id = v_app.id) then
    perform set_config('jobradar.inbound_sync', 'off', true);
    raise exception 'already_applied';
  end if;

  insert into public.inbound_applications (
    application_id, job_id, company_id, candidate_id, candidate_name, candidate_email,
    candidate_phone, candidate_city, cv, cv_document_id, match_profile, similarity,
    cover_letter, answers
  ) values (
    v_app.id, p_job_id, v_job.company_id, v_uid,
    coalesce(nullif(btrim(v_profile.full_name), ''), v_cv.structured #>> '{identity,fullName}'),
    v_email,
    coalesce(v_profile.phone, v_cv.structured #>> '{identity,phone}'),
    v_profile.city,
    v_cv.structured, v_cv.id,
    jsonb_build_object(
      'city', v_profile.city,
      'mobility', v_profile.mobility,
      'targetRole', v_profile.target_role,
      'targetRoles', to_jsonb(coalesce(v_profile.target_roles, '{}')),
      'contracts', to_jsonb(coalesce(v_profile.contract_types, '{}')),
      'yearsExperience', v_profile.years_experience,
      -- Answers given to Radar during onboarding: matching uses them too.
      'answers', coalesce((select c.answers from public.cv_documents c
        where c.user_id = v_uid and c.kind = 'original' and c.answers is not null
        order by c.updated_at desc limit 1), '{}'::jsonb)
    ),
    case when v_profile.embedding is not null and v_job.embedding is not null
      then 1 - (v_job.embedding operator(extensions.<=>) v_profile.embedding) end,
    v_app.cover_letter,
    v_answers
  ) returning id into v_inbound;

  update public.applications
  set channel = 'jobradar', status = 'sent', sent_at = now(), shared_at = now(),
      recruiter_stage = 'new', next_reminder_at = null
  where id = v_app.id;
  perform set_config('jobradar.inbound_sync', 'off', true);
  return v_inbound;
end;
$$;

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
  insert into public.audit_log (actor_id, action, target, meta)
  values (null, 'account.deleted', null, '{}'::jsonb);
end;
$$;

-- ───────────────────────── Columns and last helpers ─────────────────────────
drop function if exists private.is_demo();
drop function if exists private.is_demo_user(uuid);
drop index if exists public.profiles_single_demo_idx;
alter table public.profiles drop column if exists is_demo;
alter table public.jobs drop column if exists demo_only;
alter table public.companies drop column if exists is_demo;
