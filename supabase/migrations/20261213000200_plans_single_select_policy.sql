-- One permissive SELECT policy per role on plans (advisor: multiple_permissive_policies).
drop policy "plans: anyone can read active plans" on public.plans;
drop policy "plans: admin can read all plans" on public.plans;

create policy "plans: visitors read active plans" on public.plans
  for select to anon using (active);
create policy "plans: signed-in read active plans, admins read all" on public.plans
  for select to authenticated using (active or (select private.is_admin()));
