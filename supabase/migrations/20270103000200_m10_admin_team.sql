-- M10 part 1 · Back-office team list (with e-mail and two-step status) and role by e-mail.
-- Admins only: staff e-mails are shown to admins, never to other roles.

create or replace function public.admin_team()
returns table (user_id uuid, full_name text, email text, role text, has_mfa boolean,
               suspended_at timestamptz, created_at timestamptz)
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
  select p.user_id, p.full_name, u.email::text, p.role,
         exists (select 1 from auth.mfa_factors f
                 where f.user_id = p.user_id and f.factor_type = 'totp' and f.status = 'verified'),
         p.suspended_at, p.created_at
  from public.profiles p
  join auth.users u on u.id = p.user_id
  where p.role in ('admin', 'moderator', 'support', 'viewer')
  order by case p.role when 'admin' then 0 when 'moderator' then 1 when 'support' then 2 else 3 end,
           p.created_at;
end;
$$;
revoke all on function public.admin_team() from public, anon;
grant execute on function public.admin_team() to authenticated;

-- Gives a back-office role to an existing account found by e-mail (admins only).
create or replace function public.admin_set_role_by_email(p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (select private.is_admin()) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  select id into v_id from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
  if v_id is null then
    raise exception 'unknown user' using errcode = 'P0002';
  end if;
  perform public.admin_set_role(v_id, p_role);
end;
$$;
revoke all on function public.admin_set_role_by_email(text, text) from public, anon;
grant execute on function public.admin_set_role_by_email(text, text) to authenticated;
