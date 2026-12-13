-- Lot 3: keep the CV analysis (score criteria, strengths, improvements, questions) and the
-- user's answers next to the CV they belong to. Owner access is covered by the existing
-- "cv_documents: owner full access" policy.
alter table public.cv_documents
  add column analysis jsonb,
  add column answers jsonb not null default '{}'::jsonb,
  add column analyzed_at timestamptz;

comment on column public.cv_documents.analysis is
  'CvAnalysis (lib/cv/schema.ts): score criteria, strengths, improvements and questions.';
comment on column public.cv_documents.answers is
  'Answers given by the user to the analysis questions, keyed by question id.';
