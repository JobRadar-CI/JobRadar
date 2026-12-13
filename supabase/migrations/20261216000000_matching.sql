-- Lot 6 · Matching (CLAUDE.md §10).
-- Score = vector similarity (50) + city/mobility (20) + contract (10) + level (10) + freshness (10).
-- The database returns the similarity; the rules and their explanations live in lib/matching.

-- Nearest live offers to the user's profile, or the similarity of given offers.
-- SECURITY INVOKER: with a user session, RLS only exposes the caller's own profile,
-- so asking for someone else's id returns nothing. The nightly job uses the service role.
create or replace function public.match_jobs(
  p_user_id uuid,
  p_limit integer default 50,
  p_job_ids uuid[] default null
)
returns table (job_id uuid, similarity double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select j.id,
         1 - (j.embedding operator(extensions.<=>) p.embedding)
  from public.profiles p
  join public.jobs j on j.embedding is not null
  where p.user_id = p_user_id
    and p.embedding is not null
    and j.expires_at > now()
    and (p_job_ids is null or j.id = any (p_job_ids))
    and (p_job_ids is not null or not j.is_suspicious)
  order by j.embedding operator(extensions.<=>) p.embedding
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;
revoke all on function public.match_jobs(uuid, integer, uuid[]) from public, anon;
grant execute on function public.match_jobs(uuid, integer, uuid[]) to authenticated, service_role;

-- A user may (re)compute their own recommendations right after their CV is ready:
-- they can only write rows for themselves, so the worst case is a wrong score for them.
grant insert (user_id, job_id, score, reasons), delete on public.job_matches to authenticated;
grant update (score, reasons) on public.job_matches to authenticated;
create policy "job_matches: owner can insert" on public.job_matches
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "job_matches: owner can delete" on public.job_matches
  for delete to authenticated using (user_id = (select auth.uid()));

-- …and store their profile embedding (computed by the server from their CV).
grant update (embedding) on public.profiles to authenticated;

-- Generic caller for scheduled routes; the 6-hour jobs pipeline keeps its own function.
create or replace function private.call_app_cron(p_path text)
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
    url := rtrim(app_url, '/') || p_path,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || secret,
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function private.call_app_cron(text) from public, anon, authenticated;

-- Nightly matching for every active profile, at 02:00 UTC (02:00 in Abidjan).
select cron.schedule('matches-nightly', '0 2 * * *', $$select private.call_app_cron('/api/cron/matches')$$);
