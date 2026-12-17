-- M11 · Messages from the public /contact form, read in the back-office.
-- Anyone may send one (visitors too); only admins may read them or change their status.
-- Deleted with the account of their author (personal data).

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  contact text not null check (char_length(btrim(contact)) between 5 and 200),
  topic text not null check (topic in ('compte', 'cv', 'offres', 'paiement', 'arnaque', 'recruteur', 'autre')),
  message text not null check (char_length(btrim(message)) between 10 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'closed'))
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_user_idx on public.contact_messages (user_id);

create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();

alter table public.contact_messages enable row level security;

revoke all on public.contact_messages from anon, authenticated;
grant insert (user_id, name, contact, topic, message) on public.contact_messages to anon, authenticated;
grant select, update (status) on public.contact_messages to authenticated;

create policy "contact_messages: anyone can send" on public.contact_messages
  for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

create policy "contact_messages: admins read" on public.contact_messages
  for select to authenticated
  using ((select private.is_admin()));

create policy "contact_messages: admins update the status" on public.contact_messages
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Spam brake: at most 30 messages in 10 minutes for the whole site.
create or replace function private.contact_messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.contact_messages
      where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many messages' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function private.contact_messages_rate_limit() from public, anon, authenticated;

create trigger contact_messages_rate_limit before insert on public.contact_messages
  for each row execute function private.contact_messages_rate_limit();
