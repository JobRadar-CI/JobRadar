-- Test account flag (test@gmail.com, created by `pnpm account:test`). Set only by the
-- service role: it is not in the columns users may update, so a user cannot set or clear
-- it. Test accounts are left out of the admin statistics.
alter table public.profiles add column is_test boolean not null default false;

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
    'users', (select count(*) from public.profiles where not is_test),
    'users_7d', (select count(*) from public.profiles where not is_test and created_at > now() - interval '7 days'),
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
