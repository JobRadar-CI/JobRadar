-- M5 part 2: each recruiter message also points to the candidate's application, so the
-- candidate lists the messages of one application without reading the recruiter's side.
alter table public.recruiter_messages
  add column application_id uuid references public.applications (id) on delete cascade;
create index recruiter_messages_application_idx on public.recruiter_messages (application_id, created_at);

create or replace function private.fill_message_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.application_id := (select i.application_id from public.inbound_applications i where i.id = new.inbound_id);
  return new;
end;
$$;
revoke all on function private.fill_message_application() from public, anon, authenticated;

create trigger recruiter_messages_fill_application
  before insert on public.recruiter_messages
  for each row execute function private.fill_message_application();
