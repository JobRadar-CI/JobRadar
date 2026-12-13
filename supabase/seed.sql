-- Fictitious development data (CLAUDE.md §16). Companies and offers are invented.
-- Applied by `supabase db reset` on a local stack only; never pushed to a hosted project.

insert into public.job_sources (id, name, kind) values
  ('00000000-0000-4000-8000-000000000001', 'manual', 'manual')
on conflict (name) do nothing;

insert into public.jobs (
  source_id, external_id, title, company, city, contract_type, salary_min, salary_max,
  description, skills, published_at, expires_at, trust_score, is_suspicious
) values
  ('00000000-0000-4000-8000-000000000001', 'seed-1', 'Responsable entrepôt', 'Lagune Logistique', 'Abidjan · Yopougon',
    'CDI', 450000, 600000, 'Gérer les flux entrants et sortants d’un entrepôt de 4 000 m², encadrer 15 personnes.',
    array['SAP', 'gestion des stocks', 'encadrement', 'Excel'], now() - interval '2 hours', now() + interval '45 days', 90, false),
  ('00000000-0000-4000-8000-000000000001', 'seed-2', 'Gestionnaire des stocks', 'Banque Akwaba', 'Abidjan · Plateau',
    'CDD 12 mois', null, null, 'Suivi des inventaires et des approvisionnements du siège.',
    array['inventaires', 'Excel', 'VBA'], now() - interval '1 day', now() + interval '45 days', 85, false),
  ('00000000-0000-4000-8000-000000000001', 'seed-3', 'Coordinateur supply chain', 'Ébène Telecom', 'Abidjan · Marcory',
    'CDI', null, null, 'Coordination des fournisseurs et des livraisons, poste hybride.',
    array['supply chain', 'négociation', 'ERP'], now() - interval '3 days', now() + interval '45 days', 80, false),
  ('00000000-0000-4000-8000-000000000001', 'seed-4', 'Agent logistique urgent', null, 'Abidjan',
    null, null, null, 'Frais de dossier de 10 000 FCFA à payer avant l’entretien. Contact WhatsApp uniquement.',
    array[]::text[], now() - interval '5 hours', now() + interval '45 days', 10, true)
on conflict (source_id, external_id) do nothing;
