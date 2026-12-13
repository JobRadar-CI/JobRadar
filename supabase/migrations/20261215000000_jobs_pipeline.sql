-- Lot 5 · Jobs pipeline (CLAUDE.md §10).
-- Enrichment columns, deduplication fingerprint and embeddings.
-- Embedding dimension 1024: default size of the candidate providers (e.g. Voyage);
-- the demo embedder uses the same size so switching provider only means re-embedding.

alter table public.jobs
  add column category text,
  add column experience_level text
    check (experience_level in ('debutant', 'junior', 'confirme', 'senior')),
  add column scam_signals text[] not null default '{}',
  add column fingerprint text,
  add column enriched_at timestamptz,
  add column embedding extensions.vector(1024);

create index jobs_fingerprint_idx on public.jobs (fingerprint);
create index jobs_embedding_idx on public.jobs
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.profiles
  add column embedding extensions.vector(1024);

alter table public.job_sources
  add column last_stats jsonb;

-- Every 6 hours, Supabase Cron calls the app's pipeline route (CLAUDE.md §18).
-- The app URL and the shared secret live in Vault, set once per project:
--   select vault.create_secret('<https://app-url>', 'app_url');
--   select vault.create_secret('<CRON_SECRET>', 'cron_secret');
-- Without these secrets the call is skipped.
create or replace function private.call_jobs_pipeline()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  app_url text;
  secret text;
begin
  select decrypted_secret into app_url from vault.decrypted_secrets where name = 'app_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret';
  if app_url is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(app_url, '/') || '/api/cron/jobs',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || secret,
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function private.call_jobs_pipeline() from public, anon, authenticated;

select cron.schedule('jobs-pipeline', '0 */6 * * *', 'select private.call_jobs_pipeline()');
