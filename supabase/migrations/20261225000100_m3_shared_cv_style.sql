-- M3 · CV builder: a CV shared by link keeps its look (style, section order, hidden sections).
-- The photo is never shared.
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
  select structured, template, style, section_order, hidden_sections,
         share_hide_contact, share_expires_at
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
    'style', doc.style - 'photo',
    'section_order', to_jsonb(doc.section_order),
    'hidden_sections', to_jsonb(doc.hidden_sections),
    'expires_at', doc.share_expires_at
  );
end;
$$;
revoke all on function public.shared_cv(text) from public;
grant execute on function public.shared_cv(text) to anon, authenticated;
