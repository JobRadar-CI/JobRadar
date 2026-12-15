-- M4 · Recruiter space: companies, their members and invitations, the recruiter role,
-- company verification by an admin, and a public `logos` bucket.
-- MVP rule: one account = one role. A candidate account that already has a CV or an
-- application cannot become a recruiter (another e-mail address is needed).

-- ───────────────────────── Helpers ─────────────────────────
create or replace function private.slugify(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(
    lower(translate(coalesce(p_text, ''),
      'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçÑñŸÿ',
      'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNnYy')),
    '[^a-z0-9]+', '-', 'g'));
$$;

-- ───────────────────────── Companies ─────────────────────────
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  sector text check (char_length(sector) <= 80),
  size text check (size in ('1-10', '11-50', '51-200', '201-500', '500+')),
  city text check (char_length(city) <= 80),
  website text check (website ~ '^https?://' and char_length(website) <= 200),
  rccm text check (char_length(rccm) <= 40),
  description text check (char_length(description) <= 2000),
  benefits text check (char_length(benefits) <= 1000),
  logo_path text check (char_length(logo_path) <= 200),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  rejection_reason text check (char_length(rejection_reason) <= 500),
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index companies_status_idx on public.companies (status, created_at);
create index companies_verified_by_idx on public.companies (verified_by);
create index companies_created_by_idx on public.companies (created_by);
alter table public.companies enable row level security;
create trigger companies_updated_at before update on public.companies
  for each row execute function public.set_updated_at();

create table public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  job_title text check (char_length(job_title) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, user_id)
);
-- MVP: a recruiter belongs to one company.
create unique index company_members_one_company_idx on public.company_members (user_id);
alter table public.company_members enable row level security;
create trigger company_members_updated_at before update on public.company_members
  for each row execute function public.set_updated_at();

create table public.company_invitations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  role text not null default 'member' check (role in ('owner', 'member')),
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index company_invitations_pending_idx
  on public.company_invitations (company_id, lower(email)) where accepted_at is null;
create index company_invitations_invited_by_idx on public.company_invitations (invited_by);
alter table public.company_invitations enable row level security;
create trigger company_invitations_updated_at before update on public.company_invitations
  for each row execute function public.set_updated_at();

create or replace function private.company_role(p_company_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.company_members m
  where m.company_id = p_company_id and m.user_id = (select auth.uid());
$$;
revoke all on function private.company_role(uuid) from public, anon;
grant execute on function private.company_role(uuid) to authenticated;

-- ───────────────────────── Policies ─────────────────────────
-- Verified companies are public (company page); members and admins see their own.
create policy "companies: anyone can read verified companies" on public.companies
  for select to anon
  using (status = 'verified');
create policy "companies: verified, members or admins can read" on public.companies
  for select to authenticated
  using (
    status = 'verified'
    or (select private.company_role(id)) is not null
    or (select private.is_admin())
  );
-- Owners edit their company; admins too. Protected columns are guarded by a trigger.
create policy "companies: owner or admin can update" on public.companies
  for update to authenticated
  using ((select private.company_role(id)) = 'owner' or (select private.is_admin()))
  with check ((select private.company_role(id)) = 'owner' or (select private.is_admin()));
-- Creation only through register_company(); deletion only by account deletion cascade.

create policy "company_members: same company or admin can read" on public.company_members
  for select to authenticated
  using ((select private.company_role(company_id)) is not null or (select private.is_admin()));
create policy "company_members: owner can remove a member" on public.company_members
  for delete to authenticated
  using ((select private.company_role(company_id)) = 'owner' and user_id <> (select auth.uid()));

create policy "company_invitations: members can read" on public.company_invitations
  for select to authenticated
  using ((select private.company_role(company_id)) is not null or (select private.is_admin()));
create policy "company_invitations: owner can invite" on public.company_invitations
  for insert to authenticated
  with check (
    (select private.company_role(company_id)) = 'owner'
    and invited_by = (select auth.uid())
    and accepted_at is null
  );
create policy "company_invitations: owner can cancel" on public.company_invitations
  for delete to authenticated
  using ((select private.company_role(company_id)) = 'owner' and accepted_at is null);

-- Status fields change only through admin_set_company_status(); renaming a verified
-- company (or changing its RCCM) sends it back to verification.
create or replace function private.guard_company_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('jobradar.company_admin', true), '') <> 'on' then
    if new.status is distinct from old.status
       or new.verified_at is distinct from old.verified_at
       or new.verified_by is distinct from old.verified_by
       or new.rejection_reason is distinct from old.rejection_reason
       or new.slug is distinct from old.slug
       or new.created_by is distinct from old.created_by then
      raise exception 'protected company fields' using errcode = '42501';
    end if;
    if old.status <> 'pending'
       and (new.name is distinct from old.name or new.rccm is distinct from old.rccm) then
      new.status := 'pending';
      new.verified_at := null;
      new.verified_by := null;
      new.rejection_reason := null;
    end if;
  end if;
  return new;
end;
$$;
create trigger companies_guard before update on public.companies
  for each row execute function private.guard_company_update();

-- ───────────────────────── Functions ─────────────────────────
-- Turns the signed-in account into a recruiter account and creates its company (pending).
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
  if v_role is null or v_role = 'admin' or (select private.is_demo()) then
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
revoke all on function public.register_company(text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.register_company(text, text, text, text, text, text, text, text, text) to authenticated;

-- Joins a company from an invitation sent to the signed-in user's e-mail address.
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
  if v_role = 'admin' or (select private.is_demo())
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
revoke all on function public.accept_company_invitation(text) from public, anon;
grant execute on function public.accept_company_invitation(text) to authenticated;

-- Admin decision on a company, written to the audit log.
create or replace function public.admin_set_company_status(p_company_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_status not in ('verified', 'rejected', 'pending') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  if p_status = 'rejected' and char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'reason required' using errcode = '22023';
  end if;
  perform set_config('jobradar.company_admin', 'on', true);
  update public.companies
  set status = p_status,
      rejection_reason = case when p_status = 'rejected' then left(btrim(p_reason), 500) end,
      verified_at = case when p_status = 'verified' then now() end,
      verified_by = case when p_status = 'verified' then (select auth.uid()) end
  where id = p_company_id;
  if not found then
    raise exception 'company not found' using errcode = 'P0002';
  end if;
  perform set_config('jobradar.company_admin', 'off', true);
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), 'company.' || p_status, p_company_id::text,
          jsonb_build_object('reason', left(coalesce(p_reason, ''), 200)));
end;
$$;
revoke all on function public.admin_set_company_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_company_status(uuid, text, text) to authenticated;

-- ───────────────────────── Storage: public `logos` bucket ─────────────────────────
-- Paths are `{company_id}/logo.{ext}`. Logos are public (company pages, offers).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create or replace function private.can_edit_logo(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folder text := (storage.foldername(p_name))[1];
begin
  if v_folder is null or v_folder !~ '^[0-9a-f-]{36}$' then
    return false;
  end if;
  return (select private.company_role(v_folder::uuid)) is not null;
end;
$$;
revoke all on function private.can_edit_logo(text) from public, anon;
grant execute on function private.can_edit_logo(text) to authenticated;

create policy "logos: members can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'logos' and (select private.can_edit_logo(name)));
create policy "logos: members can update" on storage.objects
  for update to authenticated
  using (bucket_id = 'logos' and (select private.can_edit_logo(name)))
  with check (bucket_id = 'logos' and (select private.can_edit_logo(name)));
create policy "logos: members can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'logos' and (select private.can_edit_logo(name)));
