-- Chantier 1 · External offers: a user pastes an offer seen elsewhere (Facebook,
-- WhatsApp, a company site, a poster). It is saved as a private row of public.jobs,
-- so scoring, favourites and application preparation work as for any offer, but only
-- its author can ever read it. Never in the catalogue, the matching or the admin lists.

insert into public.job_sources (name, kind)
values ('Offres ajoutées par les utilisateurs', 'user_shared')
on conflict (name) do nothing;

alter table public.jobs
  add column owner_id uuid references auth.users (id) on delete cascade,
  add column contact text check (char_length(contact) <= 300),
  add column owner_hidden_at timestamptz,
  add constraint jobs_private_fields check (
    owner_id is not null or (contact is null and owner_hidden_at is null)
  );
create index jobs_owner_idx on public.jobs (owner_id, created_at desc) where owner_id is not null;

comment on column public.jobs.owner_id is
  'Set for an external offer added by a user: private to that user, never in the catalogue.';

-- Read: catalogue offers as before; a private offer only by its owner (admins included).
drop policy "jobs: signed-in can read" on public.jobs;
create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated
  using (
    case
      when owner_id is not null then owner_id = (select auth.uid())
      else not demo_only or (select private.is_demo()) or (select private.is_admin())
    end
  );

-- Write: admins on the catalogue only; owners on their own private offers only.
drop policy "jobs: admin can insert" on public.jobs;
drop policy "jobs: admin can update" on public.jobs;
drop policy "jobs: admin can delete" on public.jobs;
create policy "jobs: admin can insert" on public.jobs
  for insert to authenticated
  with check ((select private.is_admin()) and owner_id is null);
create policy "jobs: admin can update" on public.jobs
  for update to authenticated
  using ((select private.is_admin()) and owner_id is null)
  with check ((select private.is_admin()) and owner_id is null);
create policy "jobs: admin can delete" on public.jobs
  for delete to authenticated
  using ((select private.is_admin()) and owner_id is null);

create policy "jobs: owner can insert a private offer" on public.jobs
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and source_id = (select s.id from public.job_sources s where s.kind = 'user_shared'
                     and s.name = 'Offres ajoutées par les utilisateurs')
    and not demo_only
  );
create policy "jobs: owner can update a private offer" on public.jobs
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "jobs: owner can delete a private offer" on public.jobs
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Matching: private offers are never recommended, and only scored for their owner.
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
    and (not j.demo_only or p.is_demo)
    and (j.owner_id is null or (p_job_ids is not null and j.owner_id = p_user_id))
    and (p_job_ids is null or j.id = any (p_job_ids))
    and (p_job_ids is not null or not j.is_suspicious)
  order by j.embedding operator(extensions.<=>) p.embedding
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

-- Quota: external offers analysed per month (free: 10; passes: a high anti-abuse cap).
alter table public.usage_counters add column external_offers integer not null default 0;
update public.plans set limits = limits || '{"external_offers_per_month": 10}' where code = 'free';
update public.plans set limits = limits || '{"external_offers_per_month": 200}' where code <> 'free';

create or replace function public.use_quota(p_kind text, p_dry_run boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan text;
  v_limits jsonb;
  v_key text;
  v_since date;
  v_used integer;
  v_limit integer;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  case p_kind
    when 'agent_messages' then v_key := 'agent_messages_per_day'; v_since := current_date;
    when 'cover_letters' then v_key := 'cover_letters_per_month'; v_since := date_trunc('month', current_date)::date;
    when 'cv_generations' then v_key := 'cv_generations_total'; v_since := date '2000-01-01';
    when 'matches_viewed' then v_key := 'matches_per_week'; v_since := date_trunc('week', current_date)::date;
    when 'external_offers' then v_key := 'external_offers_per_month'; v_since := date_trunc('month', current_date)::date;
    else raise exception 'unknown quota %', p_kind using errcode = '22023';
  end case;

  if not p_dry_run then
    perform pg_advisory_xact_lock(hashtext(v_uid::text || ':' || p_kind));
  end if;

  select s.plan into v_plan
  from public.subscriptions s
  where s.user_id = v_uid and s.starts_at <= now() and s.ends_at > now()
  order by s.ends_at desc
  limit 1;
  v_plan := coalesce(v_plan, 'free');
  select p.limits into v_limits from public.plans p where p.code = v_plan;
  v_limit := (v_limits ->> v_key)::integer;

  execute format(
    'select coalesce(sum(%I), 0) from public.usage_counters where user_id = $1 and period_start >= $2',
    p_kind)
  into v_used using v_uid, v_since;

  if v_limit is not null and v_used >= v_limit then
    return jsonb_build_object('allowed', false, 'used', v_used, 'limit', v_limit, 'plan', v_plan);
  end if;

  if not p_dry_run then
    execute format(
      'insert into public.usage_counters as u (user_id, period_start, %1$I) values ($1, current_date, 1)
       on conflict (user_id, period_start) do update set %1$I = u.%1$I + 1, updated_at = now()',
      p_kind)
    using v_uid;
    v_used := v_used + 1;
  end if;
  return jsonb_build_object('allowed', true, 'used', v_used, 'limit', v_limit, 'plan', v_plan);
end;
$$;
revoke all on function public.use_quota(text, boolean) from public, anon;
grant execute on function public.use_quota(text, boolean) to authenticated;
