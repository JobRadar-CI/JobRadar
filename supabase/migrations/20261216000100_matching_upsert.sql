-- Lot 6 · An upsert (insert … on conflict do update) also rewrites the key columns:
-- allow it on the user's own rows; the "owner can mark" policy still checks user_id.
grant update (user_id, job_id) on public.job_matches to authenticated;
