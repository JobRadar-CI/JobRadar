-- M5 part 2: applying through JobRadar, the recruiter's candidate pipeline and messages.
--
-- A candidate applies to a company offer with an explicit confirmation. The database then
-- takes a snapshot of what is shared (improved or tailored CV, letter, answers, contact),
-- so the recruiter never reads the candidate's own tables. The recruiter moves the
-- application through a pipeline; its stage is mirrored on the candidate's application.

-- ───────────────────────── Candidate side ─────────────────────────
alter table public.applications
  add column channel text not null default 'self' check (channel in ('self', 'jobradar')),
  add column recruiter_stage text
    check (recruiter_stage in ('new', 'shortlisted', 'interview', 'offer', 'hired', 'rejected')),
  add column recruiter_seen_at timestamptz,
  add column interview_at timestamptz,
  add column interview_place text,
  add column shared_at timestamptz;

comment on column public.applications.recruiter_stage is
  'Mirror of inbound_applications.status, written by the database only.';

-- The candidate keeps full access to their application, except the recruiter mirror.
create or replace function private.guard_application_mirror()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('jobradar.inbound_sync', true), '') = 'on' then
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
revoke all on function private.guard_application_mirror() from public, anon, authenticated;

create trigger applications_guard_mirror
  before update on public.applications
  for each row execute function private.guard_application_mirror();

create or replace function private.guard_application_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('jobradar.inbound_sync', true), '') <> 'on'
    and (new.channel <> 'self' or new.recruiter_stage is not null or new.shared_at is not null
      or new.recruiter_seen_at is not null or new.interview_at is not null) then
    raise exception 'recruiter fields are read-only' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_application_insert() from public, anon, authenticated;

create trigger applications_guard_insert
  before insert on public.applications
  for each row execute function private.guard_application_insert();

-- ───────────────────────── Recruiter side ─────────────────────────
create table public.inbound_applications (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  candidate_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'new'
    check (status in ('new', 'shortlisted', 'interview', 'offer', 'hired', 'rejected')),
  candidate_name text,
  candidate_email text,
  candidate_phone text,
  candidate_city text,
  -- CvProfile snapshot (lib/cv/schema.ts) and the matching inputs, so the score the
  -- recruiter sees is the one the candidate saw.
  cv jsonb not null,
  cv_document_id uuid references public.cv_documents (id) on delete set null,
  match_profile jsonb not null default '{}'::jsonb,
  similarity double precision,
  cover_letter text,
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  note text check (note is null or char_length(note) <= 2000),
  interview_at timestamptz,
  interview_place text check (interview_place is null or char_length(interview_place) <= 200),
  seen_at timestamptz,
  shared_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index inbound_applications_job_idx on public.inbound_applications (job_id, status);
create index inbound_applications_company_idx on public.inbound_applications (company_id, shared_at desc);
create index inbound_applications_candidate_idx on public.inbound_applications (candidate_id);
create index inbound_applications_cv_idx on public.inbound_applications (cv_document_id);

create trigger inbound_applications_updated_at before update on public.inbound_applications
  for each row execute function public.set_updated_at();

alter table public.inbound_applications enable row level security;

-- Members of the company (and admins) read the applications sent to its offers.
create policy "inbound: company members or admins can read" on public.inbound_applications
  for select to authenticated
  using ((select private.company_role(company_id)) is not null or (select private.is_admin()));
-- Members move the pipeline and keep an internal note; nothing else (column grants).
create policy "inbound: company members can update" on public.inbound_applications
  for update to authenticated
  using ((select private.company_role(company_id)) is not null)
  with check ((select private.company_role(company_id)) is not null);

revoke all on public.inbound_applications from anon, authenticated;
grant select on public.inbound_applications to authenticated;
grant update (status, note, interview_at, interview_place, seen_at)
  on public.inbound_applications to authenticated;

-- Keeps status_changed_at and the candidate's mirror in step.
create or replace function private.touch_inbound()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  if new.status = 'interview' and new.interview_at is null then
    raise exception 'interview_date_required';
  end if;
  return new;
end;
$$;
revoke all on function private.touch_inbound() from public, anon, authenticated;

create trigger inbound_applications_touch
  before update on public.inbound_applications
  for each row execute function private.touch_inbound();

create or replace function private.mirror_inbound()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('jobradar.inbound_sync', 'on', true);
  update public.applications a
  set recruiter_stage = new.status,
      recruiter_seen_at = coalesce(new.seen_at, a.recruiter_seen_at),
      interview_at = case when new.status = 'interview' then new.interview_at else a.interview_at end,
      interview_place = case when new.status = 'interview' then new.interview_place else a.interview_place end,
      status = case new.status
        when 'interview' then 'interview'
        when 'offer' then 'offer'
        when 'hired' then 'offer'
        when 'rejected' then 'rejected'
        else a.status
      end
  where a.id = new.application_id;
  perform set_config('jobradar.inbound_sync', 'off', true);
  return new;
end;
$$;
revoke all on function private.mirror_inbound() from public, anon, authenticated;

create trigger inbound_applications_mirror
  after update of status, seen_at, interview_at, interview_place on public.inbound_applications
  for each row execute function private.mirror_inbound();

-- ───────────────────────── Applying ─────────────────────────
-- The only way to create an inbound application. Everything shared is read here, by the
-- database, from the candidate's own rows: nothing the browser sends is trusted but the
-- answers to the offer's questions.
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
  if v_profile.id is null or v_profile.role <> 'candidate' or v_profile.is_demo then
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
revoke all on function public.apply_via_jobradar(uuid, text[]) from public, anon;
grant execute on function public.apply_via_jobradar(uuid, text[]) to authenticated;

-- ───────────────────────── Messages ─────────────────────────
create or replace function private.inbound_company(p_inbound_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select company_id from public.inbound_applications where id = p_inbound_id;
$$;
revoke all on function private.inbound_company(uuid) from public, anon;
grant execute on function private.inbound_company(uuid) to authenticated;

create or replace function private.inbound_candidate(p_inbound_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select candidate_id from public.inbound_applications where id = p_inbound_id;
$$;
revoke all on function private.inbound_candidate(uuid) from public, anon;
grant execute on function private.inbound_candidate(uuid) to authenticated;

create table public.recruiter_messages (
  id uuid primary key default gen_random_uuid(),
  inbound_id uuid not null references public.inbound_applications (id) on delete cascade,
  sender_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  template text not null default 'free'
    check (template in ('free', 'interview', 'rejection', 'shortlist', 'offer')),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recruiter_messages_inbound_idx on public.recruiter_messages (inbound_id, created_at);
create index recruiter_messages_sender_idx on public.recruiter_messages (sender_id);

create trigger recruiter_messages_updated_at before update on public.recruiter_messages
  for each row execute function public.set_updated_at();

alter table public.recruiter_messages enable row level security;

create policy "recruiter messages: company members and the candidate can read"
  on public.recruiter_messages for select to authenticated
  using (
    (select private.company_role(private.inbound_company(inbound_id))) is not null
    or (select private.inbound_candidate(inbound_id)) = (select auth.uid())
  );
create policy "recruiter messages: company members can send"
  on public.recruiter_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and (select private.company_role(private.inbound_company(inbound_id))) is not null
  );
create policy "recruiter messages: the candidate marks them read"
  on public.recruiter_messages for update to authenticated
  using ((select private.inbound_candidate(inbound_id)) = (select auth.uid()))
  with check ((select private.inbound_candidate(inbound_id)) = (select auth.uid()));

revoke all on public.recruiter_messages from anon, authenticated;
grant select, insert on public.recruiter_messages to authenticated;
grant update (read_at) on public.recruiter_messages to authenticated;
