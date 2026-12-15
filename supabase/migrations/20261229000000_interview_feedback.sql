-- Chantier 5 · Interview practice: Radar's feedback on a practice answer is counted
-- per month (plans.limits.interview_feedback_per_month: free 3, passes 60).
alter table public.usage_counters
  add column interview_feedback integer not null default 0 check (interview_feedback >= 0);

update public.plans set limits = limits || '{"interview_feedback_per_month": 3}' where code = 'free';
update public.plans set limits = limits || '{"interview_feedback_per_month": 60}' where code <> 'free';

-- use_quota learns 'interview_feedback'. The 'external_offers' case (chantier 1, migration
-- 20261226000000) is kept here too, so the order in which both branches land does not matter.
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
    when 'interview_feedback' then v_key := 'interview_feedback_per_month'; v_since := date_trunc('month', current_date)::date;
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
