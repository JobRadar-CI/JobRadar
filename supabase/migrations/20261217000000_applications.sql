-- Lot 7: application preparation (tailored CV, letter, messages, advice), tracking and reminders.

-- One application per user and offer: preparing again reopens the same one.
alter table public.applications
  add constraint applications_user_job_key unique (user_id, job_id),
  add column drafts jsonb,
  add column sent_at timestamptz,
  add column status_changed_at timestamptz not null default now();

comment on column public.applications.drafts is
  'ApplicationDrafts (lib/applications/schema.ts): letter variants, WhatsApp and e-mail messages, advice.';
comment on column public.applications.sent_at is
  'When the user said they applied (the app never applies for them).';

-- One tailored CV per user and offer.
create unique index cv_documents_tailored_job_key
  on public.cv_documents (user_id, job_id) where kind = 'tailored';

-- Keeps status_changed_at in step with status.
create or replace function private.touch_application_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;

create trigger applications_status_changed
  before update on public.applications
  for each row execute function private.touch_application_status();
