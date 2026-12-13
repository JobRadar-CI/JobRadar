-- Lot 4: the rewritten CV ("improved") is linked to the original it comes from, keeps the
-- list of changes shown to the user, and remembers whether the user edited it by hand.
alter table public.cv_documents
  add column based_on uuid references public.cv_documents (id) on delete cascade,
  add column changes jsonb,
  add column user_edited boolean not null default false,
  add constraint cv_documents_based_on_key unique (based_on);

comment on column public.cv_documents.based_on is
  'For an improved CV: the original CV it was rewritten from (one improved CV per original).';
comment on column public.cv_documents.changes is
  'CvChange[] (lib/cv/rewrite.ts): what Radar added or rephrased, with its source.';
