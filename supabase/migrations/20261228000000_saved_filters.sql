-- Chantier 3 · Saved search filters ("Comptable, Abidjan, CDI"), private to their owner.
-- The number of filters is capped by plan (plans.limits.saved_filters_max: free 5,
-- passes 30), checked by a trigger so the rule holds whatever the client does.
create table public.saved_filters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  filters jsonb not null check (jsonb_typeof(filters) = 'object' and pg_column_size(filters) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index saved_filters_user_name_idx on public.saved_filters (user_id, lower(btrim(name)));
alter table public.saved_filters enable row level security;

create policy "saved_filters: owner can read" on public.saved_filters
  for select to authenticated using (user_id = (select auth.uid()));
create policy "saved_filters: owner can insert" on public.saved_filters
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved_filters: owner can update" on public.saved_filters
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "saved_filters: owner can delete" on public.saved_filters
  for delete to authenticated using (user_id = (select auth.uid()));

create trigger saved_filters_updated_at before update on public.saved_filters
  for each row execute function public.set_updated_at();

update public.plans set limits = limits || '{"saved_filters_max": 5}' where code = 'free';
update public.plans set limits = limits || '{"saved_filters_max": 30}' where code <> 'free';

-- Refuses a new filter beyond the plan's cap (errcode P0001, message saved_filters_limit).
create or replace function private.check_saved_filters_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_max integer;
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtext('saved_filters:' || new.user_id::text));
  select s.plan into v_plan
  from public.subscriptions s
  where s.user_id = new.user_id and s.starts_at <= now() and s.ends_at > now()
  order by s.ends_at desc
  limit 1;
  select (p.limits ->> 'saved_filters_max')::integer into v_max
  from public.plans p where p.code = coalesce(v_plan, 'free');
  select count(*) into v_count from public.saved_filters where user_id = new.user_id;
  if v_max is not null and v_count >= v_max then
    raise exception 'saved_filters_limit' using errcode = 'P0001', hint = v_max::text;
  end if;
  return new;
end;
$$;
revoke all on function private.check_saved_filters_limit() from public;
create trigger saved_filters_limit before insert on public.saved_filters
  for each row execute function private.check_saved_filters_limit();
