-- M3 · CV builder: 20 templates read from the database, per-CV style and sections.

create table public.cv_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 40),
  layout text not null check (layout in (
    'classic', 'band', 'sidebar', 'margin', 'centered', 'timeline', 'minimal', 'dense', 'shapes'
  )),
  ats_level text not null check (ats_level in ('++', '+')),
  has_photo boolean not null default false,
  default_style jsonb not null default '{}'::jsonb,
  tier text not null default 'free' check (tier in ('free', 'pass')),
  active boolean not null default true,
  sort int not null default 0,
  usage_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.cv_templates
  for each row execute function public.set_updated_at();
alter table public.cv_templates enable row level security;

-- Template list: public read (gallery, pricing page); admins edit (M10). Rights come from here,
-- never from code.
grant select on public.cv_templates to anon, authenticated;
revoke insert, update, delete on public.cv_templates from anon, authenticated;
grant update (name, tier, active, sort) on public.cv_templates to authenticated;
create policy "cv_templates: visitors read active templates" on public.cv_templates
  for select to anon using (active);
create policy "cv_templates: signed-in read active templates, admins read all" on public.cv_templates
  for select to authenticated using (active or (select private.is_admin()));
create policy "cv_templates: admin can update" on public.cv_templates
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Free by default: Clair, Moderne, Abidjan, Ivoire, Compact, Premier emploi (MODULES §M3).
insert into public.cv_templates (slug, name, layout, ats_level, has_photo, tier, sort, default_style) values
  ('clair',          'Clair',          'classic',  '++', false, 'free',  1, '{"color": "#2563EB", "font": "marque"}'),
  ('moderne',        'Moderne',        'band',     '+',  false, 'free',  2, '{"color": "#081D35", "font": "marque"}'),
  ('abidjan',        'Abidjan',        'sidebar',  '+',  true,  'free',  3, '{"color": "#0E6B5C", "font": "geometrique"}'),
  ('lagune',         'Lagune',         'margin',   '++', false, 'pass',  4, '{"color": "#0E7490", "font": "sobre"}'),
  ('plateau',        'Plateau',        'centered', '++', false, 'pass',  5, '{"color": "#1E3A8A", "font": "elegante"}'),
  ('ebene',          'Ébène',          'sidebar',  '+',  true,  'pass',  6, '{"color": "#1F2937", "font": "marque"}'),
  ('savane',         'Savane',         'timeline', '+',  false, 'pass',  7, '{"color": "#B45309", "font": "geometrique"}'),
  ('atlantique',     'Atlantique',     'band',     '+',  true,  'pass',  8, '{"color": "#1D4ED8", "font": "sobre"}'),
  ('baobab',         'Baobab',         'classic',  '++', false, 'pass',  9, '{"color": "#3F6212", "font": "robuste"}'),
  ('ivoire',         'Ivoire',         'minimal',  '++', false, 'free', 10, '{"color": "#081D35", "font": "sobre", "spacing": "aere"}'),
  ('cacao',          'Cacao',          'sidebar',  '+',  true,  'pass', 11, '{"color": "#7C2D12", "font": "classique"}'),
  ('horizon',        'Horizon',        'margin',   '+',  false, 'pass', 12, '{"color": "#6D28D9", "font": "geometrique"}'),
  ('prestige',       'Prestige',       'centered', '++', false, 'pass', 13, '{"color": "#111827", "font": "classique"}'),
  ('chronologie',    'Chronologie',    'timeline', '+',  false, 'pass', 14, '{"color": "#0B7F5D", "font": "marque"}'),
  ('compact',        'Compact',        'dense',    '++', false, 'free', 15, '{"color": "#081D35", "font": "sobre", "size": "s", "spacing": "serre"}'),
  ('creatif',        'Créatif',        'shapes',   '+',  true,  'pass', 16, '{"color": "#BE185D", "font": "geometrique"}'),
  ('manguier',       'Manguier',       'shapes',   '+',  true,  'pass', 17, '{"color": "#C2410C", "font": "marque"}'),
  ('tech',           'Tech',           'dense',    '++', false, 'pass', 18, '{"color": "#2563EB", "font": "robuste", "size": "s"}'),
  ('academique',     'Académique',     'minimal',  '++', false, 'pass', 19, '{"color": "#334155", "font": "elegante"}'),
  ('premier-emploi', 'Premier emploi', 'band',     '++', false, 'free', 20, '{"color": "#0B7F5D", "font": "marque"}');

-- Old name of the "Premier emploi" template (M3 space).
update public.cv_documents set template = 'premier-emploi' where template = 'premier';
update public.cv_documents set template = 'clair'
  where template is not null and template not in (select slug from public.cv_templates);
alter table public.cv_documents
  add constraint cv_documents_template_fkey foreign key (template)
    references public.cv_templates (slug) on update cascade;
create index cv_documents_template_idx on public.cv_documents (template);

-- Per-CV look and section layout. Changing them never touches the content (`structured`).
alter table public.cv_documents
  add column style jsonb not null default '{}'::jsonb check (jsonb_typeof(style) = 'object'),
  add column section_order text[] check (cardinality(section_order) <= 20),
  add column hidden_sections text[] not null default '{}' check (cardinality(hidden_sections) <= 20),
  add column custom_sections jsonb check (custom_sections is null or jsonb_typeof(custom_sections) = 'array'),
  add column photo_path text check (photo_path is null or char_length(photo_path) <= 300);

-- Usage counter for the admin (M10): counted when a CV switches to a template.
create or replace function private.count_template_use()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.template is not null and new.template is distinct from old.template then
    update public.cv_templates set usage_count = usage_count + 1 where slug = new.template;
  end if;
  return new;
end;
$$;
revoke all on function private.count_template_use() from public, anon, authenticated;
create trigger count_template_use after update of template on public.cv_documents
  for each row execute function private.count_template_use();

-- Pricing page wording follows the template tiers.
update public.plans
  set features = (
    select jsonb_agg(case when f->>'label' = 'Modèles de CV'
      then jsonb_build_object('label', 'Modèles de CV', 'value', '6 modèles, dont Clair et Premier emploi')
      else f end)
    from jsonb_array_elements(features) f)
  where code = 'free' and features @> '[{"label": "Modèles de CV"}]';
update public.plans
  set features = (
    select jsonb_agg(case when f->>'label' = 'Modèles de CV'
      then jsonb_build_object('label', 'Modèles de CV', 'value', 'Les 20 modèles')
      else f end)
    from jsonb_array_elements(features) f)
  where code in ('week', 'month') and features @> '[{"label": "Modèles de CV"}]';
