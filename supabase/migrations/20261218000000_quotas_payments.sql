-- Lot 8: quotas of the free plan, Mobile Money payments and passes (CLAUDE.md §9 and §12).
-- Users cannot write usage_counters, payments or subscriptions directly: everything goes
-- through the functions below. Prices and limits stay in public.plans.

alter table public.payments
  add column paid_at timestamptz,
  add column subscription_id uuid references public.subscriptions (id) on delete set null;
create index payments_subscription_id_idx on public.payments (subscription_id);

comment on column public.payments.raw is
  'Provider data (transaction check). For the demo provider: {"demo": "paid" | "refused"}.';

-- ───────────────────────── Quotas ─────────────────────────
-- Counts one use of a quota for the signed-in user, if their plan allows it.
-- p_kind: agent_messages (per day), cover_letters (per month), cv_generations (in total),
-- matches_viewed (per week). A limit missing from plans.limits means unlimited.
-- With p_dry_run, only reports the current use.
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
    else raise exception 'unknown quota %', p_kind using errcode = '22023';
  end case;

  -- One counter update at a time per user and quota.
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

-- ───────────────────────── Payments ─────────────────────────
-- Creates a pending payment for the signed-in user, at the price of the plans table.
create or replace function public.start_payment(p_plan text, p_provider text, p_operator text)
returns table (id uuid, provider_ref text, amount_fcfa integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_amount integer;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_operator not in ('wave', 'orange', 'mtn', 'moov') or p_provider !~ '^[a-z]{2,20}$' then
    raise exception 'invalid payment' using errcode = '22023';
  end if;
  select p.amount_fcfa into v_amount
  from public.plans p
  where p.code = p_plan and p.active and p.code <> 'free' and p.amount_fcfa > 0;
  if v_amount is null then
    raise exception 'unknown plan' using errcode = '22023';
  end if;
  -- Anti-abuse: at most 10 payment attempts per hour.
  if (select count(*) from public.payments x
      where x.user_id = v_uid and x.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many attempts' using errcode = '54000';
  end if;

  return query
  insert into public.payments as pay (user_id, plan, amount_fcfa, provider, operator, provider_ref)
  values (v_uid, p_plan, v_amount, p_provider, p_operator,
          'JR' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)))
  returning pay.id, pay.provider_ref, pay.amount_fcfa;
end;
$$;
revoke all on function public.start_payment(text, text, text) from public, anon;
grant execute on function public.start_payment(text, text, text) to authenticated;

-- Demo provider only: the user plays the Mobile Money operator on the test checkout page.
-- It records the answer as the provider would; only the webhook can activate a pass.
create or replace function public.demo_settle_payment(p_provider_ref text, p_outcome text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if p_outcome not in ('paid', 'refused') then
    raise exception 'invalid outcome' using errcode = '22023';
  end if;
  update public.payments
  set raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('demo', p_outcome), updated_at = now()
  where provider_ref = p_provider_ref
    and user_id = (select auth.uid())
    and provider = 'demo'
    and status = 'pending';
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;
revoke all on function public.demo_settle_payment(text, text) from public, anon;
grant execute on function public.demo_settle_payment(text, text) to authenticated;

-- Webhook only (service role): marks a checked payment as paid and grants or extends the
-- pass. Idempotent: a payment already paid returns 'already' and changes nothing.
create or replace function public.activate_payment(p_provider_ref text, p_check jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments%rowtype;
  v_days integer;
  v_start timestamptz;
  v_subscription uuid;
begin
  select * into v_payment from public.payments where provider_ref = p_provider_ref for update;
  if not found then
    return 'unknown';
  end if;
  if v_payment.status = 'paid' then
    return 'already';
  end if;

  select p.duration_days into v_days from public.plans p where p.code = v_payment.plan;
  if v_days is null then
    raise exception 'plan without duration' using errcode = '22023';
  end if;
  -- Paying before the end of a pass extends it (CLAUDE.md §12).
  select greatest(now(), coalesce(max(s.ends_at), now())) into v_start
  from public.subscriptions s
  where s.user_id = v_payment.user_id and s.ends_at > now();

  insert into public.subscriptions (user_id, plan, starts_at, ends_at)
  values (v_payment.user_id, v_payment.plan, v_start, v_start + make_interval(days => v_days))
  returning id into v_subscription;

  update public.payments
  set status = 'paid', paid_at = now(), subscription_id = v_subscription,
      raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('check', p_check), updated_at = now()
  where id = v_payment.id;
  return 'activated';
end;
$$;
revoke all on function public.activate_payment(text, jsonb) from public, anon, authenticated;
grant execute on function public.activate_payment(text, jsonb) to service_role;

-- Webhook only (service role): a refused or cancelled payment. A paid one stays paid.
create or replace function public.fail_payment(p_provider_ref text, p_check jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  update public.payments
  set status = 'failed', raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('check', p_check),
      updated_at = now()
  where provider_ref = p_provider_ref and status = 'pending';
  get diagnostics v_updated = row_count;
  return case when v_updated = 1 then 'failed' else 'unchanged' end;
end;
$$;
revoke all on function public.fail_payment(text, jsonb) from public, anon, authenticated;
grant execute on function public.fail_payment(text, jsonb) to service_role;
