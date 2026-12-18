-- M10 part 2 · Moderators moderate, every staff role sees the dashboard, admins manage
-- payments (read, export), plans and the system status.

-- ───────────────────────── Moderation ─────────────────────────
-- Admins and moderators.
create or replace function private.can_moderate()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_admin_role(array['moderator']));
$$;
revoke all on function private.can_moderate() from public, anon;
grant execute on function private.can_moderate() to authenticated;

drop policy "companies: verified, members or admins can read" on public.companies;
create policy "companies: verified, members or moderators can read" on public.companies
  for select to authenticated
  using (
    status = 'verified'
    or (select private.company_role(id)) is not null
    or (select private.can_moderate())
  );

drop policy "company_members: same company or admin can read" on public.company_members;
create policy "company_members: same company or moderators can read" on public.company_members
  for select to authenticated
  using ((select private.company_role(company_id)) is not null or (select private.can_moderate()));

drop policy "jobs: signed-in can read" on public.jobs;
create policy "jobs: signed-in can read" on public.jobs
  for select to authenticated
  using (
    case
      when owner_id is not null then owner_id = (select auth.uid())
      when company_id is not null then
        status = 'published'
        or (select private.company_role(company_id)) is not null
        or (select private.can_moderate())
      else true
    end
  );

-- Moderators check suspicious catalogue offers (mark safe, take out); only admins
-- create or delete catalogue offers.
drop policy "jobs: admin (catalogue) or owner (private) can update" on public.jobs;
create policy "jobs: moderators (catalogue) or owner (private) can update" on public.jobs
  for update to authenticated
  using (
    case when owner_id is null then (select private.can_moderate())
         else owner_id = (select auth.uid()) end
  )
  with check (
    case when owner_id is null then (select private.can_moderate())
         else owner_id = (select auth.uid()) end
  );

drop policy "app_settings: admins can read" on public.app_settings;
create policy "app_settings: moderators can read" on public.app_settings
  for select to authenticated using ((select private.can_moderate()));

create or replace function public.admin_set_company_status(p_company_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.can_moderate()) then
    raise exception 'moderators only' using errcode = '42501';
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

create or replace function public.admin_set_job_status(p_job_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.jobs%rowtype;
begin
  if not (select private.can_moderate()) then
    raise exception 'moderators only' using errcode = '42501';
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

-- ───────────────────────── Dashboard ─────────────────────────
-- Every staff role sees the figures; money and AI costs only for admins (null otherwise).
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  result jsonb;
  v_admin boolean := (select private.is_admin());
begin
  if not (select private.has_admin_role(array['moderator', 'support', 'viewer'])) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'users', (select count(*) from public.profiles where not is_test),
    'users_7d', (select count(*) from public.profiles where not is_test and created_at > now() - interval '7 days'),
    'cvs', (select count(distinct user_id) from public.cv_documents where kind = 'original'),
    'applications', (select count(*) from public.applications),
    'active_passes', (select count(distinct user_id) from public.subscriptions where starts_at <= now() and ends_at > now()),
    'revenue_30d_fcfa', case when v_admin then (select coalesce(sum(amount_fcfa), 0) from public.payments
                         where status = 'paid' and paid_at > now() - interval '30 days') end,
    'payments_failed_30d', case when v_admin then (select count(*) from public.payments
                            where status = 'failed' and created_at > now() - interval '30 days') end,
    'jobs_active', (select count(*) from public.jobs where expires_at > now()),
    'jobs_suspicious', (select count(*) from public.jobs where expires_at > now() and is_suspicious),
    'jobs_to_review', (select count(*) from public.jobs where status = 'submitted'),
    'companies_to_verify', (select count(*) from public.companies where status = 'pending'),
    'messages_new', (select count(*) from public.contact_messages where status = 'new'),
    'agent_messages_7d', (select count(*) from public.messages
                          where role = 'user' and created_at > now() - interval '7 days'),
    'signups_30d', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', c) order by d), '[]'::jsonb)
      from (select g::date as d,
                   (select count(*) from public.profiles p
                    where not p.is_test and p.created_at >= g and p.created_at < g + interval '1 day') as c
            from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') g) t),
    'ai_usage_30d', case when v_admin then (
      select coalesce(jsonb_agg(jsonb_build_object('model', model, 'calls', calls,
                                                   'input_tokens', tin, 'output_tokens', tout)), '[]'::jsonb)
      from (select coalesce(model, 'inconnu') as model, count(*) as calls,
                   coalesce(sum(input_tokens), 0) as tin, coalesce(sum(output_tokens), 0) as tout
            from public.messages
            where role = 'assistant' and created_at > now() - interval '30 days'
            group by 1 order by 2 desc) t) end
  ) into result;
  return result;
end;
$$;

-- ───────────────────────── Payments ─────────────────────────
-- Admins only. The payer's name, never phone or e-mail; the raw provider data stays out.
create or replace function public.admin_payments(p_status text default null, p_limit integer default 100)
returns table (id uuid, created_at timestamptz, paid_at timestamptz, plan text, amount_fcfa integer,
               provider text, operator text, status text, provider_ref text, receipt_number bigint,
               full_name text)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query
  select pa.id, pa.created_at, pa.paid_at, pa.plan, pa.amount_fcfa, pa.provider, pa.operator,
         pa.status, pa.provider_ref, pa.receipt_number, pr.full_name
  from public.payments pa
  left join public.profiles pr on pr.user_id = pa.user_id
  where p_status is null or pa.status = p_status
  order by pa.created_at desc
  limit least(greatest(p_limit, 1), 1000);
end;
$$;
revoke all on function public.admin_payments(text, integer) from public, anon;
grant execute on function public.admin_payments(text, integer) to authenticated;

-- ───────────────────────── Plans ─────────────────────────
-- Admins edit a plan (price, duration, quotas, texts, visibility); journalised.
create or replace function public.admin_update_plan(
  p_code text, p_name text, p_amount_fcfa integer, p_duration_days integer, p_tagline text,
  p_limits jsonb, p_features jsonb, p_active boolean, p_highlight boolean, p_position integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.plans%rowtype;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  select * into v_old from public.plans where code = p_code for update;
  if v_old.id is null then
    raise exception 'unknown plan' using errcode = 'P0002';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 40
     or p_amount_fcfa is null or p_amount_fcfa not between 0 and 1000000
     or (p_duration_days is not null and p_duration_days not between 1 and 366)
     or (p_code = 'free' and (p_amount_fcfa <> 0 or p_duration_days is not null or not p_active))
     or jsonb_typeof(coalesce(p_limits, '{}')) <> 'object'
     or jsonb_typeof(coalesce(p_features, '[]')) <> 'array'
     or exists (select 1 from jsonb_each(coalesce(p_limits, '{}')) e
                where e.key not in ('cv_generations_total', 'cover_letters_per_month',
                                    'agent_messages_per_day', 'matches_per_week')
                   or jsonb_typeof(e.value) <> 'number' or (e.value)::numeric < 0) then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  update public.plans set
    name = btrim(p_name), amount_fcfa = p_amount_fcfa, duration_days = p_duration_days,
    tagline = nullif(btrim(coalesce(p_tagline, '')), ''), limits = coalesce(p_limits, '{}'),
    features = coalesce(p_features, '[]'), active = p_active, highlight = p_highlight,
    position = coalesce(p_position, v_old.position)
  where code = p_code;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), 'plan.updated', p_code,
          jsonb_build_object('amount_before', v_old.amount_fcfa, 'amount_after', p_amount_fcfa,
                             'active', p_active));
end;
$$;
revoke all on function public.admin_update_plan(text, text, integer, integer, text, jsonb, jsonb, boolean, boolean, integer) from public, anon;
grant execute on function public.admin_update_plan(text, text, integer, integer, text, jsonb, jsonb, boolean, boolean, integer) to authenticated;

-- ───────────────────────── System status ─────────────────────────
-- Scheduled tasks with their last run, and storage use per bucket (admins only).
create or replace function public.admin_system()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'crons', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', j.jobname, 'schedule', j.schedule, 'active', j.active,
        'last_status', r.status, 'last_start', r.start_time,
        'last_message', left(coalesce(r.return_message, ''), 160)) order by j.jobname), '[]'::jsonb)
      from cron.job j
      left join lateral (select d.status, d.start_time, d.return_message from cron.job_run_details d
                         where d.jobid = j.jobid order by d.start_time desc limit 1) r on true),
    'storage', (
      select coalesce(jsonb_agg(jsonb_build_object('bucket', b, 'files', n, 'bytes', s) order by b), '[]'::jsonb)
      from (select o.bucket_id as b, count(*) as n,
                   coalesce(sum((o.metadata->>'size')::bigint), 0) as s
            from storage.objects o group by o.bucket_id) t),
    'checked_at', now()
  );
end;
$$;
revoke all on function public.admin_system() from public, anon;
grant execute on function public.admin_system() to authenticated;
