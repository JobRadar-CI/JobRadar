-- M1: passes page and paywalls. Everything a plan shows comes from public.plans, so the
-- page works with any number of plans and any price grid (docs/MODULES_A_CONSTRUIRE.md).

-- ───────────────────────── Plan texts ─────────────────────────
-- features: [{"label": "Offres recommandées", "value": "10 / semaine"}, ...]
-- value "oui" shows a tick, a missing label shows a dash in the comparison table.
alter table public.plans
  add column tagline text,
  add column features jsonb not null default '[]'::jsonb
    check (jsonb_typeof(features) = 'array'),
  add column highlight boolean not null default false;

update public.plans set
  tagline = 'Pour découvrir JobRadar',
  features = '[
    {"label": "Offres recommandées", "value": "10 / semaine"},
    {"label": "Lettres de motivation", "value": "3 / mois"},
    {"label": "Messages à Radar", "value": "30 / jour"},
    {"label": "CV refait par Radar", "value": "1"},
    {"label": "Suivi des candidatures", "value": "oui"}
  ]'::jsonb
where code = 'free';

update public.plans set
  tagline = 'Une semaine pour postuler partout',
  features = '[
    {"label": "Offres recommandées", "value": "Illimitées"},
    {"label": "Lettres de motivation", "value": "Illimitées"},
    {"label": "Messages à Radar", "value": "Illimités"},
    {"label": "CV refait par Radar", "value": "Illimité"},
    {"label": "Suivi des candidatures", "value": "oui"},
    {"label": "CV adapté à chaque offre", "value": "oui"}
  ]'::jsonb
where code = 'week';

update public.plans set
  tagline = 'Un mois pour décrocher le poste',
  highlight = true,
  features = '[
    {"label": "Offres recommandées", "value": "Illimitées"},
    {"label": "Lettres de motivation", "value": "Illimitées"},
    {"label": "Messages à Radar", "value": "Illimités"},
    {"label": "CV refait par Radar", "value": "Illimité"},
    {"label": "Suivi des candidatures", "value": "oui"},
    {"label": "CV adapté à chaque offre", "value": "oui"},
    {"label": "Simulation d’entretien", "value": "oui"}
  ]'::jsonb
where code = 'month';

-- ───────────────────────── Receipts ─────────────────────────
create sequence private.receipt_number_seq;
alter table public.payments add column receipt_number bigint unique;

-- Same as Lot 8, plus a receipt number given once, when the payment is paid.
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
      receipt_number = nextval('private.receipt_number_seq'),
      raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('check', p_check), updated_at = now()
  where id = v_payment.id;
  return 'activated';
end;
$$;
revoke all on function public.activate_payment(text, jsonb) from public, anon, authenticated;
grant execute on function public.activate_payment(text, jsonb) to service_role;

-- ───────────────────────── Waiting list ─────────────────────────
-- Production without a payment provider: "Me prévenir à l'ouverture" records the interest.
create table public.payment_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null references public.plans (code),
  operator text check (operator in ('wave', 'orange', 'mtn', 'moov')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, plan)
);
create index payment_waitlist_plan_idx on public.payment_waitlist (plan);
alter table public.payment_waitlist enable row level security;

grant select, insert, update on public.payment_waitlist to authenticated;
create policy "waitlist: owner reads, admins read all" on public.payment_waitlist
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "waitlist: owner adds" on public.payment_waitlist
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "waitlist: owner changes operator" on public.payment_waitlist
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- The shared demo account only looks at the page.
create trigger payment_waitlist_block_demo before insert or update on public.payment_waitlist
  for each row execute function private.block_demo_account();

create trigger payment_waitlist_updated_at before update on public.payment_waitlist
  for each row execute function public.set_updated_at();
