-- M3 · "Mon CV" space: version names, share links, more templates.

alter table public.cv_documents
  add column title text check (char_length(title) <= 160),
  -- Share link: random token, expiring, revocable (null = not shared).
  add column share_token text unique check (char_length(share_token) between 32 and 80),
  add column share_expires_at timestamptz,
  add column share_hide_contact boolean not null default true;

-- Tailored CVs are named after their offer.
update public.cv_documents c
  set title = left(j.title || coalesce(' · ' || j.company, ''), 160)
  from public.jobs j
  where c.kind = 'tailored' and c.job_id = j.id and c.title is null;

/**
 * Public read of a shared CV, for /cv/[token] (anonymous visitors included).
 * Returns only the CV content, never the owner's id; e-mail and phone are removed when
 * the owner chose so. Unknown, revoked or expired links all answer "expired".
 */
create or replace function public.shared_cv(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  doc record;
  cv jsonb;
begin
  if p_token is null or char_length(p_token) < 32 then
    return jsonb_build_object('status', 'expired');
  end if;
  select structured, template, share_hide_contact, share_expires_at
    into doc
    from public.cv_documents
    where share_token = p_token;
  if not found or doc.share_expires_at is null or doc.share_expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  cv := coalesce(doc.structured, '{}'::jsonb);
  if doc.share_hide_contact and cv ? 'identity' then
    cv := jsonb_set(cv, '{identity}',
      (cv -> 'identity') || jsonb_build_object('email', null, 'phone', null));
  end if;
  return jsonb_build_object(
    'status', 'ok',
    'cv', cv,
    'template', doc.template,
    'expires_at', doc.share_expires_at
  );
end;
$$;
revoke all on function public.shared_cv(text) from public;
grant execute on function public.shared_cv(text) to anon, authenticated;

-- Templates on the passes page (the choice is checked in the app).
update public.plans set features = features || '[{"label": "Modèles de CV", "value": "Clair, Moderne, Premier emploi"}]'::jsonb
  where code = 'free' and not features @> '[{"label": "Modèles de CV"}]';
update public.plans set features = features || '[{"label": "Modèles de CV", "value": "Les 4, dont Compact"}]'::jsonb
  where code in ('week', 'month') and not features @> '[{"label": "Modèles de CV"}]';
