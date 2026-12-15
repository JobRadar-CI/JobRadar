-- M4 · Keeps every company owned: when the last owner leaves (or deletes the account),
-- the oldest remaining member becomes owner; a company left without members is deleted.
create or replace function private.after_company_member_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.company_members m where m.company_id = old.company_id) then
    delete from public.companies c where c.id = old.company_id;
  elsif not exists (
    select 1 from public.company_members m where m.company_id = old.company_id and m.role = 'owner'
  ) then
    update public.company_members set role = 'owner'
    where id = (
      select m.id from public.company_members m
      where m.company_id = old.company_id
      order by m.created_at
      limit 1
    );
  end if;
  return null;
end;
$$;
revoke all on function private.after_company_member_delete() from public, anon, authenticated;

create trigger company_members_after_delete after delete on public.company_members
  for each row execute function private.after_company_member_delete();

-- A member removed from a company goes back to a plain account (no company space).
create or replace function private.after_company_member_removed_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles p set role = 'candidate'
  where p.user_id = old.user_id and p.role = 'recruiter';
  return null;
end;
$$;
revoke all on function private.after_company_member_removed_role() from public, anon, authenticated;

create trigger company_members_after_delete_role after delete on public.company_members
  for each row execute function private.after_company_member_removed_role();
