-- M6 part 2 · "Pas pour moi" with a reason, and saved searches that become alerts.

-- Why an offer was hidden (kept for later matching work; never shown to anyone else).
alter table public.job_matches
  add column dismiss_reason text
    check (dismiss_reason in ('metier', 'ville', 'salaire', 'contrat', 'deja', 'autre'));
grant update (dismiss_reason) on public.job_matches to authenticated;

-- A saved search can send an alert: every hour ("immediate"), daily or weekly, by push
-- and/or e-mail. alert_checked_at is the end of the last window the cron looked at.
alter table public.saved_filters
  add column alert_frequency text not null default 'off'
    check (alert_frequency in ('off', 'immediate', 'daily', 'weekly')),
  add column alert_push boolean not null default true,
  add column alert_email boolean not null default false,
  add column alert_checked_at timestamptz;
create index saved_filters_alerts_idx on public.saved_filters (alert_checked_at)
  where alert_frequency <> 'off';
