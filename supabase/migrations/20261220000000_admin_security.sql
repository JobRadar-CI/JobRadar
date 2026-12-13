-- Lot 10: rate limiting, audit log and admin back-office functions (CLAUDE.md §15, §17).

-- ───────────────────────── Rate limiting ─────────────────────────
-- Fixed windows per user and action. Private schema: not reachable through the API.
create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table private.rate_limits enable row level security;
revoke all on private.rate_limits from public, anon, authenticated;

-- Counts one hit for the signed-in user; false when the limit of the window is reached.
-- The server calls it with fixed values per action (upload, agent, ...).
create or replace function public.hit_rate_limit(p_action text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_window timestamptz;
  v_hits integer;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_action !~ '^[a-z_]{2,30}$' or p_max < 1 or p_window_seconds not between 10 and 86400 then
    raise exception 'invalid rate limit' using errcode = '22023';
  end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into private.rate_limits as r (key, window_start, hits)
  values (p_action || ':' || v_uid, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  -- Old windows are cleaned now and then (about 1 call in 200).
  if random() < 0.005 then
    delete from private.rate_limits where window_start < now() - interval '2 days';
  end if;
  return v_hits <= p_max;
end;
$$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.hit_rate_limit(text, integer, integer) to authenticated;

-- ───────────────────────── Audit log ─────────────────────────
-- Admin actions, written with the admin's own session. Never personal data in meta.
create or replace function public.log_admin_action(p_action text, p_target text, p_meta jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_action !~ '^[a-z_.]{3,60}$' then
    raise exception 'invalid action' using errcode = '22023';
  end if;
  insert into public.audit_log (actor_id, action, target, meta)
  values ((select auth.uid()), p_action, left(p_target, 200), coalesce(p_meta, '{}'::jsonb));
end;
$$;
revoke all on function public.log_admin_action(text, text, jsonb) from public, anon;
grant execute on function public.log_admin_action(text, text, jsonb) to authenticated;

-- Account deletion now leaves an anonymous trace (no name, no id of the deleted user).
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

-- Pass activations are recorded too (amount and plan only).
create or replace function private.audit_payment_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'paid' and old.status is distinct from 'paid' then
    insert into public.audit_log (actor_id, action, target, meta)
    values (new.user_id, 'payment.paid', new.id::text,
            jsonb_build_object('plan', new.plan, 'amount_fcfa', new.amount_fcfa, 'provider', new.provider));
  end if;
  return new;
end;
$$;
create trigger payments_audit_paid after update of status on public.payments
  for each row execute function private.audit_payment_paid();

-- ───────────────────────── Admin back-office ─────────────────────────
-- Figures for the admin dashboard, in one call. Counts and sums only.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  result jsonb;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'cvs', (select count(distinct user_id) from public.cv_documents where kind = 'original'),
    'applications', (select count(*) from public.applications),
    'active_passes', (select count(distinct user_id) from public.subscriptions where starts_at <= now() and ends_at > now()),
    'revenue_30d_fcfa', (select coalesce(sum(amount_fcfa), 0) from public.payments
                         where status = 'paid' and paid_at > now() - interval '30 days'),
    'payments_failed_30d', (select count(*) from public.payments
                            where status = 'failed' and created_at > now() - interval '30 days'),
    'jobs_active', (select count(*) from public.jobs where expires_at > now()),
    'jobs_suspicious', (select count(*) from public.jobs where expires_at > now() and is_suspicious),
    'agent_messages_7d', (select count(*) from public.messages
                          where role = 'user' and created_at > now() - interval '7 days'),
    'ai_usage_30d', (
      select coalesce(jsonb_agg(jsonb_build_object('model', model, 'calls', calls,
                                                   'input_tokens', tin, 'output_tokens', tout)), '[]'::jsonb)
      from (select coalesce(model, 'inconnu') as model, count(*) as calls,
                   coalesce(sum(input_tokens), 0) as tin, coalesce(sum(output_tokens), 0) as tout
            from public.messages
            where role = 'assistant' and created_at > now() - interval '30 days'
            group by 1 order by 2 desc) t)
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

-- User list for support: no e-mail, phone or CV content (data minimisation).
create or replace function public.admin_users(p_search text default null, p_limit integer default 50)
returns table (
  user_id uuid, full_name text, city text, role text, created_at timestamptz,
  plan text, has_cv boolean, applications bigint
)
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
  select p.user_id, p.full_name, p.city, p.role::text, p.created_at,
         coalesce((select s.plan from public.subscriptions s
                   where s.user_id = p.user_id and s.starts_at <= now() and s.ends_at > now()
                   order by s.ends_at desc limit 1), 'free'),
         exists (select 1 from public.cv_documents c where c.user_id = p.user_id and c.kind = 'original'),
         (select count(*) from public.applications a where a.user_id = p.user_id)
  from public.profiles p
  where p_search is null or p.full_name ilike '%' || replace(replace(p_search, '%', ''), '_', '') || '%'
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 200);
end;
$$;
revoke all on function public.admin_users(text, integer) from public, anon;
grant execute on function public.admin_users(text, integer) to authenticated;
