-- M10 part 1 · Back-office team roles, account suspension, feature flags, testimonials.
-- Roles: admin (everything), moderator (moderation), support (messages, users read),
-- viewer (read only). Checked on the server and here, in RLS and functions.

-- ───────────────────────── Roles ─────────────────────────
alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('candidate', 'admin', 'recruiter', 'moderator', 'support', 'viewer'));

-- Suspension: set only through admin_set_suspended(), not in the columns users may update.
alter table public.profiles add column suspended_at timestamptz;

-- The back-office role of the signed-in user, or null.
create or replace function private.staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p
  where p.user_id = (select auth.uid())
    and p.role in ('admin', 'moderator', 'support', 'viewer')
    and p.suspended_at is null;
$$;

-- True for admins and for the listed roles.
create or replace function private.has_admin_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select private.staff_role()) = 'admin'
                  or (select private.staff_role()) = any (p_roles), false);
$$;

revoke all on function private.staff_role() from public, anon;
grant execute on function private.staff_role() to authenticated;
revoke all on function private.has_admin_role(text[]) from public, anon;
grant execute on function private.has_admin_role(text[]) to authenticated;

-- A suspended admin loses admin rights at once.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin' and p.suspended_at is null
  );
$$;

-- ───────────────────────── Audit ─────────────────────────
-- Every staff role but viewer writes its own actions.
create or replace function public.log_admin_action(p_action text, p_target text, p_meta jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.has_admin_role(array['moderator', 'support'])) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  if p_action !~ '^[a-z_.]{3,60}$' then
    raise exception 'invalid action' using errcode = '22023';
  end if;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), p_action, left(p_target, 200), coalesce(p_meta, '{}'::jsonb));
end;
$$;

-- Viewers read the journal too (read only).
drop policy "audit_log: admin can read" on public.audit_log;
create policy "audit_log: admin or viewer can read" on public.audit_log
  for select to authenticated
  using ((select private.has_admin_role(array['viewer'])));

-- Support handles contact messages.
drop policy "contact_messages: admins read" on public.contact_messages;
create policy "contact_messages: admins or support read" on public.contact_messages
  for select to authenticated
  using ((select private.has_admin_role(array['support'])));
drop policy "contact_messages: admins update the status" on public.contact_messages;
create policy "contact_messages: admins or support update the status" on public.contact_messages
  for update to authenticated
  using ((select private.has_admin_role(array['support'])))
  with check ((select private.has_admin_role(array['support'])));

-- ───────────────────────── Users list ─────────────────────────
-- Support and viewers read it too. Still no e-mail, phone or CV content.
drop function public.admin_users(text, integer);
create function public.admin_users(p_search text default null, p_limit integer default 50)
returns table (
  user_id uuid, full_name text, city text, role text, created_at timestamptz,
  plan text, has_cv boolean, applications bigint, suspended_at timestamptz
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not (select private.has_admin_role(array['support', 'viewer'])) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  return query
  select p.user_id, p.full_name, p.city, p.role::text, p.created_at,
         coalesce((select s.plan from public.subscriptions s
                   where s.user_id = p.user_id and s.starts_at <= now() and s.ends_at > now()
                   order by s.ends_at desc limit 1), 'free'),
         exists (select 1 from public.cv_documents c where c.user_id = p.user_id and c.kind = 'original'),
         (select count(*) from public.applications a where a.user_id = p.user_id),
         p.suspended_at
  from public.profiles p
  where p_search is null or p.full_name ilike '%' || replace(replace(p_search, '%', ''), '_', '') || '%'
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 200);
end;
$$;
revoke all on function public.admin_users(text, integer) from public, anon;
grant execute on function public.admin_users(text, integer) to authenticated;

-- Suspends or reactivates an account (admins only). Never oneself, never another admin.
create or replace function public.admin_set_suspended(p_user_id uuid, p_suspend boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'not on yourself' using errcode = '22023';
  end if;
  select role into v_role from public.profiles where user_id = p_user_id;
  if v_role is null then
    raise exception 'unknown user' using errcode = 'P0002';
  end if;
  if v_role = 'admin' then
    raise exception 'not on an admin' using errcode = '22023';
  end if;
  update public.profiles
     set suspended_at = case when p_suspend then coalesce(suspended_at, now()) else null end
   where user_id = p_user_id;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), case when p_suspend then 'user.suspended' else 'user.reactivated' end,
          p_user_id::text, '{}'::jsonb);
end;
$$;
revoke all on function public.admin_set_suspended(uuid, boolean) from public, anon;
grant execute on function public.admin_set_suspended(uuid, boolean) to authenticated;

-- ───────────────────────── Team ─────────────────────────
-- Gives or removes a back-office role (admins only). Recruiter accounts keep their role;
-- an admin cannot change their own role, so the last admin can never remove themselves.
create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_role not in ('candidate', 'admin', 'moderator', 'support', 'viewer') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'not on yourself' using errcode = '22023';
  end if;
  select role into v_old from public.profiles where user_id = p_user_id;
  if v_old is null then
    raise exception 'unknown user' using errcode = 'P0002';
  end if;
  if v_old = 'recruiter' then
    raise exception 'recruiter account' using errcode = '22023';
  end if;
  if v_old = p_role then
    return;
  end if;
  update public.profiles set role = p_role where user_id = p_user_id;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), 'team.role_changed', p_user_id::text,
          jsonb_build_object('from', v_old, 'to', p_role));
end;
$$;
revoke all on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- ───────────────────────── Feature flags ─────────────────────────
create table public.feature_flags (
  key text primary key check (key ~ '^[a-z_]{3,40}$'),
  label text not null,
  description text,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger feature_flags_updated_at before update on public.feature_flags
  for each row execute function public.set_updated_at();
alter table public.feature_flags enable row level security;
revoke all on public.feature_flags from anon, authenticated;
grant select on public.feature_flags to anon, authenticated;
grant update (enabled) on public.feature_flags to authenticated;

create policy "feature_flags: anyone can read" on public.feature_flags
  for select to anon, authenticated using (true);
create policy "feature_flags: admins switch" on public.feature_flags
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Who switched what, in the journal.
create or replace function private.audit_feature_flag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_by := (select auth.uid());
  if new.enabled is distinct from old.enabled then
    insert into public.audit_log (actor_id, action, target, meta)
    values ((select auth.uid()), 'flag.changed', new.key, jsonb_build_object('enabled', new.enabled));
  end if;
  return new;
end;
$$;
revoke all on function private.audit_feature_flag() from public, anon, authenticated;
create trigger feature_flags_audit before update on public.feature_flags
  for each row execute function private.audit_feature_flag();

insert into public.feature_flags (key, label, description, enabled) values
  ('signups_open', 'Inscriptions des candidats',
   'Fermé : la page d’inscription affiche un message et aucun compte candidat n’est créé.', true),
  ('recruiters_open', 'Inscriptions des recruteurs',
   'Fermé : la page d’inscription recruteur affiche un message.', true);

-- ───────────────────────── Testimonials ─────────────────────────
-- Real testimonials only, published with the person's written consent (date required).
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  city text check (city is null or char_length(city) <= 60),
  role_label text check (role_label is null or char_length(role_label) <= 80),
  quote text not null check (char_length(btrim(quote)) between 10 and 400),
  consent_at date not null,
  published boolean not null default false,
  position integer not null default 0
);
create trigger testimonials_updated_at before update on public.testimonials
  for each row execute function public.set_updated_at();
alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;
grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;

create policy "testimonials: visitors read published ones" on public.testimonials
  for select to anon
  using (published);
create policy "testimonials: published ones, admins read all" on public.testimonials
  for select to authenticated
  using (published or (select private.is_admin()));
create policy "testimonials: admins insert" on public.testimonials
  for insert to authenticated with check ((select private.is_admin()));
create policy "testimonials: admins update" on public.testimonials
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "testimonials: admins delete" on public.testimonials
  for delete to authenticated using ((select private.is_admin()));
