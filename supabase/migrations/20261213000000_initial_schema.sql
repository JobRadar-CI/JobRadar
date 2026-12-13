-- JobRadar · initial schema (CLAUDE.md §7).
-- RLS is enabled on every table. Personal tables: owner = auth.uid().
-- Embedding columns are added in Lot 5, once the embeddings provider (and its dimension) is chosen.

-- ───────────────────────── Extensions ─────────────────────────
create extension if not exists vector with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- ───────────────────────── Helpers ─────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ───────────────────────── Profiles ─────────────────────────
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$'),
  city text,
  target_role text,
  education_level text,
  years_experience smallint check (years_experience between 0 and 60),
  salary_expectation_fcfa integer check (salary_expectation_fcfa >= 0),
  mobility text,
  availability text,
  role text not null default 'candidate' check (role in ('candidate', 'admin', 'recruiter')),
  consent_ai_at timestamptz,
  consent_visibility boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Admin check used by policies. SECURITY DEFINER avoids recursive RLS on profiles.
create or replace function public.is_admin()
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
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- A profile row is created with every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, full_name, phone)
  values (
    new.id,
    nullif(left(new.raw_user_meta_data ->> 'full_name', 120), ''),
    case when new.phone is not null and new.phone <> '' then '+' || ltrim(new.phone, '+') end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.profile_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('experience', 'education', 'skill', 'language', 'certification')),
  data jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profile_items_profile_id_idx on public.profile_items (profile_id, kind, position);

-- ───────────────────────── Jobs catalogue ─────────────────────────
create table public.job_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('api', 'manual', 'user_shared')),
  status text not null default 'active' check (status in ('active', 'paused', 'error')),
  last_run_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.job_sources (id) on delete restrict,
  external_id text not null,
  title text not null,
  company text,
  city text,
  country text not null default 'CI',
  contract_type text,
  salary_min integer check (salary_min >= 0),
  salary_max integer check (salary_max >= 0),
  currency text not null default 'XOF',
  description text,
  skills text[] not null default '{}',
  apply_url text,
  published_at timestamptz,
  expires_at timestamptz,
  trust_score smallint not null default 50 check (trust_score between 0 and 100),
  is_suspicious boolean not null default false,
  search tsvector generated always as (
    to_tsvector(
      'french'::regconfig,
      coalesce(title, '') || ' ' || coalesce(company, '') || ' ' || coalesce(city, '') || ' ' || coalesce(description, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_id)
);
create index jobs_country_published_idx on public.jobs (country, published_at desc);
create index jobs_search_idx on public.jobs using gin (search);
create index jobs_expires_idx on public.jobs (expires_at);

create table public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  reasons jsonb not null default '[]'::jsonb,
  seen_at timestamptz,
  dismissed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
create index job_matches_user_score_idx on public.job_matches (user_id, score desc);
create index job_matches_job_id_idx on public.job_matches (job_id);

create table public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);
create index saved_jobs_job_id_idx on public.saved_jobs (job_id);

-- ───────────────────────── CV & applications ─────────────────────────
create table public.cv_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('original', 'improved', 'tailored')),
  source_path text,
  extracted_text text,
  structured jsonb,
  score smallint check (score between 0 and 100),
  template text,
  pdf_path text,
  job_id uuid references public.jobs (id) on delete set null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cv_documents_user_idx on public.cv_documents (user_id, created_at desc);
create index cv_documents_job_id_idx on public.cv_documents (job_id);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  status text not null default 'prepared'
    check (status in ('prepared', 'sent', 'followed_up', 'interview', 'offer', 'rejected')),
  cv_document_id uuid references public.cv_documents (id) on delete set null,
  cover_letter text,
  next_reminder_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index applications_user_idx on public.applications (user_id, updated_at desc);
create index applications_job_id_idx on public.applications (job_id);
create index applications_cv_document_id_idx on public.applications (cv_document_id);
create index applications_reminder_idx on public.applications (next_reminder_at) where next_reminder_at is not null;

-- ───────────────────────── Agent ─────────────────────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text,
  context text not null default 'general' check (context in ('onboarding', 'general', 'application')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_user_idx on public.conversations (user_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content jsonb not null,
  input_tokens integer,
  output_tokens integer,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- ───────────────────────── Plans, subscriptions, payments ─────────────────────────
-- Pricing lives here, never in code (§12). Values are provisional.
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('free', 'week', 'month')),
  name text not null,
  amount_fcfa integer not null check (amount_fcfa >= 0),
  duration_days integer check (duration_days > 0),
  limits jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.plans (code, name, amount_fcfa, duration_days, limits, position) values
  ('free', 'Gratuit', 0, null,
    '{"cv_generations_total": 1, "cover_letters_per_month": 3, "agent_messages_per_day": 30, "matches_per_week": 10}', 0),
  ('week', 'Pass 7 jours', 1000, 7, '{"agent_messages_per_day": 300}', 1),
  ('month', 'Pass Mensuel', 3000, 30, '{"agent_messages_per_day": 300}', 2);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null references public.plans (code),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions (user_id, ends_at desc);
create index subscriptions_plan_idx on public.subscriptions (plan);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null references public.plans (code),
  amount_fcfa integer not null check (amount_fcfa >= 0),
  provider text not null,
  operator text,
  provider_ref text not null unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_user_idx on public.payments (user_id, created_at desc);
create index payments_plan_idx on public.payments (plan);

create table public.usage_counters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  period_start date not null,
  cv_generations integer not null default 0,
  cover_letters integer not null default 0,
  agent_messages integer not null default 0,
  matches_viewed integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_start)
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

-- ───────────────────────── updated_at triggers ─────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'profile_items', 'job_sources', 'jobs', 'job_matches', 'saved_jobs',
    'cv_documents', 'applications', 'conversations', 'messages', 'plans',
    'subscriptions', 'payments', 'usage_counters', 'audit_log'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.profile_items enable row level security;
alter table public.job_sources enable row level security;
alter table public.jobs enable row level security;
alter table public.job_matches enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.cv_documents enable row level security;
alter table public.applications enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.usage_counters enable row level security;
alter table public.audit_log enable row level security;

-- Privileges: anon gets nothing but the price list; column-level grants protect sensitive columns.
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;

-- profiles: owner reads and edits a safe subset of columns (never `role`); admins read all.
revoke insert, update, delete on public.profiles from authenticated;
grant update (
  full_name, phone, city, target_role, education_level, years_experience,
  salary_expectation_fcfa, mobility, availability, consent_ai_at, consent_visibility
) on public.profiles to authenticated;

create policy "profiles: owner or admin can read" on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: owner can update" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- profile_items: owner through the profile.
create policy "profile_items: owner full access" on public.profile_items
  for all to authenticated
  using (profile_id in (select p.id from public.profiles p where p.user_id = (select auth.uid())))
  with check (profile_id in (select p.id from public.profiles p where p.user_id = (select auth.uid())));

-- Catalogue: readable by signed-in users, writable by admins (and the service role, which bypasses RLS).
create policy "job_sources: signed-in can read" on public.job_sources
  for select to authenticated using (true);
create policy "job_sources: admin can insert" on public.job_sources
  for insert to authenticated with check ((select public.is_admin()));
create policy "job_sources: admin can update" on public.job_sources
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "job_sources: admin can delete" on public.job_sources
  for delete to authenticated using ((select public.is_admin()));

create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated using (true);
create policy "jobs: admin can insert" on public.jobs
  for insert to authenticated with check ((select public.is_admin()));
create policy "jobs: admin can update" on public.jobs
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "jobs: admin can delete" on public.jobs
  for delete to authenticated using ((select public.is_admin()));

-- job_matches: computed by the service role; the owner reads them and marks seen / dismissed.
revoke insert, update, delete on public.job_matches from authenticated;
grant update (seen_at, dismissed_at) on public.job_matches to authenticated;
create policy "job_matches: owner can read" on public.job_matches
  for select to authenticated using (user_id = (select auth.uid()));
create policy "job_matches: owner can mark" on public.job_matches
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Owner-only tables (full CRUD on own rows).
create policy "saved_jobs: owner full access" on public.saved_jobs
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cv_documents: owner full access" on public.cv_documents
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "applications: owner full access" on public.applications
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "conversations: owner full access" on public.conversations
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- messages: owner reads and writes in own conversations; token counts are recorded server-side.
revoke update, delete on public.messages from authenticated;
create policy "messages: owner can read" on public.messages
  for select to authenticated
  using (conversation_id in (select c.id from public.conversations c where c.user_id = (select auth.uid())));
create policy "messages: owner can write" on public.messages
  for insert to authenticated
  with check (conversation_id in (select c.id from public.conversations c where c.user_id = (select auth.uid())));

-- Pricing: public read; admins edit.
create policy "plans: anyone can read active plans" on public.plans
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "plans: admin can update" on public.plans
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Money & quotas: owner reads only. Writes come from the payment webhook / server (service role).
revoke insert, update, delete on public.subscriptions, public.payments, public.usage_counters from authenticated;
create policy "subscriptions: owner can read" on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "payments: owner can read" on public.payments
  for select to authenticated using (user_id = (select auth.uid()));
create policy "usage_counters: owner can read" on public.usage_counters
  for select to authenticated using (user_id = (select auth.uid()));

-- Audit log: admins read; written by the server (service role).
revoke insert, update, delete on public.audit_log from authenticated;
create policy "audit_log: admin can read" on public.audit_log
  for select to authenticated using ((select public.is_admin()));

-- ───────────────────────── Storage: private `cv` bucket ─────────────────────────
-- Paths are `{user_id}/…`; files are served through 10-minute signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cv', 'cv', false, 5242880,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ]
)
on conflict (id) do nothing;

create policy "cv: owner can read" on storage.objects
  for select to authenticated
  using (bucket_id = 'cv' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cv: owner can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cv' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cv: owner can update" on storage.objects
  for update to authenticated
  using (bucket_id = 'cv' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'cv' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cv: owner can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cv' and (storage.foldername(name))[1] = (select auth.uid())::text);
