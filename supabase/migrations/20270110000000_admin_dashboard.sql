-- Back-office dashboard over a chosen period: figures, one point per day, recent payments,
-- new clients and the offers each source sent. Money for admins only, names for the roles
-- that may read users. Days are UTC, which is Ivorian time. Test accounts are left out.
create or replace function public.admin_dashboard(p_from date, p_to date)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_admin boolean := (select private.is_admin());
  v_users boolean := (select private.has_admin_role(array['support', 'viewer']));
  v_days integer := p_to - p_from + 1;
  v_start timestamptz;
  v_end timestamptz;
  v_before timestamptz;
begin
  if not (select private.has_admin_role(array['moderator', 'support', 'viewer'])) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or v_days < 1 or v_days > 366 then
    raise exception 'invalid period' using errcode = '22023';
  end if;
  v_start := p_from::timestamp at time zone 'UTC';
  v_end := (p_to + 1)::timestamp at time zone 'UTC';
  v_before := v_start - make_interval(days => v_days);

  return jsonb_build_object(
    'series', (
      select jsonb_agg(jsonb_build_object(
        'day', d.day::date,
        'signups', (select count(*) from public.profiles p where not p.is_test
                    and p.created_at >= d.day and p.created_at < d.day + interval '1 day'),
        'applications', (select count(*) from public.applications a
                    where a.created_at >= d.day and a.created_at < d.day + interval '1 day'),
        'jobs', (select count(*) from public.jobs j
                    where j.created_at >= d.day and j.created_at < d.day + interval '1 day'),
        'revenue', case when v_admin then (select coalesce(sum(pa.amount_fcfa), 0) from public.payments pa
                    where pa.status = 'paid' and pa.paid_at >= d.day and pa.paid_at < d.day + interval '1 day') end
      ) order by d.day)
      from generate_series(v_start, v_end - interval '1 day', interval '1 day') as d(day)),
    'previous', jsonb_build_object(
      'signups', (select count(*) from public.profiles p where not p.is_test
                  and p.created_at >= v_before and p.created_at < v_start),
      'applications', (select count(*) from public.applications a
                  where a.created_at >= v_before and a.created_at < v_start),
      'jobs', (select count(*) from public.jobs j
                  where j.created_at >= v_before and j.created_at < v_start),
      'revenue', case when v_admin then (select coalesce(sum(pa.amount_fcfa), 0) from public.payments pa
                  where pa.status = 'paid' and pa.paid_at >= v_before and pa.paid_at < v_start) end),
    'payments', case when v_admin then (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb)
      from (select pa.created_at, pa.amount_fcfa, pa.operator, pa.status, pr.full_name
            from public.payments pa
            left join public.profiles pr on pr.user_id = pa.user_id
            where pa.created_at >= v_start and pa.created_at < v_end
            order by pa.created_at desc limit 8) t) end,
    'clients', case when v_users then (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb)
      from (select p.created_at, p.full_name, p.city, p.role
            from public.profiles p
            where not p.is_test and p.created_at >= v_start and p.created_at < v_end
            order by p.created_at desc limit 8) t) end,
    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', s.name, 'status', s.status, 'last_run_at', s.last_run_at, 'last_error', s.last_error,
        'jobs', (select count(*) from public.jobs j where j.source_id = s.id
                 and j.created_at >= v_start and j.created_at < v_end)) order by s.name), '[]'::jsonb)
      from public.job_sources s));
end;
$$;
revoke all on function public.admin_dashboard(date, date) from public, anon;
grant execute on function public.admin_dashboard(date, date) to authenticated;
