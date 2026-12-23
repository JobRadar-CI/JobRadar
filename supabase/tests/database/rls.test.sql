-- RLS isolation tests (CLAUDE.md §15): a user never sees another user's data.
-- Run with `supabase test db` against a local stack (CI job "database").
begin;
create extension if not exists pgtap with schema extensions;
select plan(227);

-- Two users. Profiles are created by the on_auth_user_created trigger.
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-4111-8111-111111111111', 'aya@test.local', '{"full_name":"Aya Koné","consent_ai":"true"}'),
  ('22222222-2222-4222-8222-222222222222', 'koffi@test.local', '{"full_name":"Koffi Yao"}');

select is(
  (select count(*)::int from public.profiles where user_id in (
    '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')),
  2, 'a profile is created for each new user');
select is(
  (select full_name from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  'Aya Koné', 'full_name is copied from sign-up metadata');
select isnt(
  (select consent_ai_at from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  null, 'the AI consent given at sign-up is timestamped');

-- Data owned by Aya (inserted as postgres, bypassing RLS).
insert into public.job_sources (id, name, kind) values ('33333333-3333-4333-8333-333333333333', 'test', 'manual');
insert into public.jobs (id, source_id, external_id, title)
  values ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 't-1', 'Poste test');
insert into public.applications (user_id, job_id, status)
  values ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 'prepared');
insert into public.cv_documents (user_id, kind) values ('11111111-1111-4111-8111-111111111111', 'original');
insert into public.cv_documents (user_id, kind, structured, template, share_token, share_expires_at, share_hide_contact) values
  ('11111111-1111-4111-8111-111111111111', 'improved',
   '{"identity": {"fullName": "Aya", "email": "aya@exemple.ci", "phone": "+2250708123456", "city": "Abidjan"}}',
   'clair', 'shareAyaValid0123456789abcdefghijklmnopqrstu', now() + interval '7 days', true),
  ('11111111-1111-4111-8111-111111111111', 'tailored', '{"identity": {"fullName": "Aya"}}',
   'clair', 'shareAyaOld0123456789abcdefghijklmnopqrstuvwx', now() - interval '1 day', true);
insert into public.saved_jobs (user_id, job_id)
  values ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444');
insert into public.conversations (id, user_id) values ('55555555-5555-4555-8555-555555555555', '11111111-1111-4111-8111-111111111111');
insert into public.messages (conversation_id, role, content)
  values ('55555555-5555-4555-8555-555555555555', 'user', '{"text":"Bonjour"}');
insert into public.payments (user_id, plan, amount_fcfa, provider, provider_ref)
  values ('11111111-1111-4111-8111-111111111111', 'week', 1000, 'test', 'ref-1');
insert into public.job_matches (user_id, job_id, score)
  values ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 90);
update public.jobs set expires_at = now() + interval '1 day',
  embedding = array_fill(0.03125::real, array[1024])::extensions.vector
  where id = '44444444-4444-4444-8444-444444444444';
update public.profiles set embedding = array_fill(0.03125::real, array[1024])::extensions.vector
  where user_id = '11111111-1111-4111-8111-111111111111';

insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values
  ('11111111-1111-4111-8111-111111111111', 'https://push.example.test/aya', repeat('p', 40), repeat('a', 16));

-- ── As Koffi ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);

select is((select count(*)::int from public.profiles), 1, 'Koffi only sees his own profile');
select is_empty($$ select 1 from public.applications $$, 'Koffi cannot see Aya''s applications');
select is_empty($$ select 1 from public.cv_documents $$, 'Koffi cannot see Aya''s CV');
select is_empty($$ select 1 from public.saved_jobs $$, 'Koffi cannot see Aya''s saved jobs');
select is((select count(*)::int from public.cv_templates), 20, 'every user sees the 20 CV templates');
select is_empty($$ update public.cv_templates set tier = 'free' where slug = 'prestige' returning 1 $$,
  'a user cannot make a pass template free');
select throws_ok($$ insert into public.cv_templates (slug, name, layout, ats_level) values ('pirate', 'Pirate', 'classic', '++') $$,
  '42501', null, 'a user cannot add a template');
select throws_ok($$ insert into public.cv_documents (user_id, kind, template) values ('22222222-2222-4222-8222-222222222222', 'improved', 'inconnu') $$,
  '23503', null, 'a CV can only use a known template');
select is_empty($$ select 1 from public.conversations $$, 'Koffi cannot see Aya''s conversations');
select is_empty($$ select 1 from public.messages $$, 'Koffi cannot see Aya''s messages');
select is_empty($$ select 1 from public.payments $$, 'Koffi cannot see Aya''s payments');
select is_empty($$ select 1 from public.push_subscriptions $$, 'Koffi cannot see Aya''s notification devices');
select throws_ok(
  $$ insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
     values ('11111111-1111-4111-8111-111111111111', 'https://push.example.test/k', repeat('p', 40), repeat('a', 16)) $$,
  '42501', null, 'Koffi cannot register a device for Aya');
select throws_ok($$ select public.admin_overview() $$, '42501', null, 'a candidate cannot open the admin dashboard');
select throws_ok($$ select * from public.admin_users() $$, '42501', null, 'a candidate cannot list users');
select throws_ok($$ select public.log_admin_action('job.hidden', 'x') $$, '42501', null, 'a candidate cannot write in the audit log');
select is(
  (select count(*)::int from generate_series(1, 4) g where public.hit_rate_limit('test_action', 3, 60 + (g * 0))),
  3, 'the rate limit lets 3 actions through, then blocks');
select throws_ok($$ select count(*) from private.rate_limits $$, '42501', null, 'users cannot read the rate limit counters');
select is(
  (select count(*)::int from public.jobs where id = '44444444-4444-4444-8444-444444444444'),
  1, 'signed-in users can read the job catalogue');

select throws_ok(
  $$ insert into public.applications (user_id, status) values ('11111111-1111-4111-8111-111111111111', 'prepared') $$,
  '42501', null, 'Koffi cannot create an application for Aya');
select lives_ok(
  $$ update public.applications set notes = 'piraté' where user_id = '11111111-1111-4111-8111-111111111111' $$,
  'updating someone else''s rows is a silent no-op');
select throws_ok(
  $$ update public.profiles set role = 'admin' $$,
  '42501', null, 'a user cannot promote himself to admin');
select throws_ok(
  $$ insert into public.jobs (source_id, external_id, title) values ('33333333-3333-4333-8333-333333333333', 'x', 'Fausse offre') $$,
  '42501', null, 'a candidate cannot publish a job');
select throws_ok(
  $$ insert into public.payments (user_id, plan, amount_fcfa, provider, provider_ref) values ('22222222-2222-4222-8222-222222222222', 'month', 0, 'x', 'free-pass') $$,
  '42501', null, 'a user cannot grant himself a payment');
select lives_ok(
  $$ update public.profiles set full_name = 'Koffi Y.', city = 'Bouaké' $$,
  'a user can edit his own profile fields');
select lives_ok(
  $$ update public.profiles set target_roles = '{Comptable,Caissier}', contract_types = '{CDI,Stage}',
       mobility = 'cote_ivoire', remote_ok = true, salary_expectation_fcfa = 200000, salary_max_fcfa = 300000,
       availability = 'date', available_from = '2027-01-15', education_level = 'bac2', phone = '+2250708123456',
       avatar_path = '22222222-2222-4222-8222-222222222222/avatar-1.jpg', consent_visibility = true $$,
  'a user can edit his search preferences');
select throws_ok(
  $$ update public.profiles set mobility = 'partout' $$,
  '23514', null, 'mobility only takes the listed choices');
select throws_ok(
  $$ update public.profiles set target_roles = '{a,b,c,d}' $$,
  '23514', null, 'at most 3 target roles');
update public.profiles set target_roles = '{Pirate}' where user_id = '11111111-1111-4111-8111-111111111111';
select is_empty($$ select 1 from public.job_matches $$, 'Koffi cannot see Aya''s matches');
select is_empty(
  $$ select * from public.match_jobs('11111111-1111-4111-8111-111111111111', 10) $$,
  'Koffi cannot match jobs against Aya''s profile');
select throws_ok(
  $$ insert into public.job_matches (user_id, job_id, score) values ('11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 1) $$,
  '42501', null, 'Koffi cannot write a match for Aya');
select lives_ok(
  $$ insert into public.job_matches (user_id, job_id, score) values ('22222222-2222-4222-8222-222222222222', '44444444-4444-4444-8444-444444444444', 50) $$,
  'a user can store his own matches');
select throws_ok(
  $$ insert into public.messages (conversation_id, role, content) values ('55555555-5555-4555-8555-555555555555', 'user', '{"text":"intrus"}') $$,
  '42501', null, 'Koffi cannot write in Aya''s conversation with Radar');

-- Quotas and payments (lot 8).
select throws_ok(
  $$ select * from public.start_payment('free', 'demo', 'wave') $$,
  '22023', null, 'the free plan cannot be bought');
select lives_ok(
  $$ select * from public.start_payment('week', 'demo', 'wave') $$,
  'a user can start paying for a pass');
select is(
  (select amount_fcfa from public.payments where user_id = '22222222-2222-4222-8222-222222222222'),
  1000, 'the price comes from the plans table, not from the user');
select throws_ok(
  $$ select public.activate_payment('ref-1', '{}'::jsonb) $$,
  '42501', null, 'only the webhook can activate a pass');
select is(
  (select count(*)::int from generate_series(1, 3) g,
     lateral public.use_quota('cover_letters', g < 0) q where (q ->> 'allowed')::boolean),
  3, 'the free plan allows 3 letters a month');
select is((public.use_quota('cover_letters') ->> 'allowed')::boolean, false,
  'the 4th letter of the month is refused on the free plan');
select is(
  (select count(*)::int from generate_series(1, 3) g,
     lateral public.use_quota('interview_feedback', g < 0) q where (q ->> 'allowed')::boolean),
  3, 'the free plan allows 3 interview feedbacks a month');
select is((public.use_quota('interview_feedback') ->> 'allowed')::boolean, false,
  'the 4th interview feedback of the month is refused on the free plan');

-- The webhook (service role) activates Koffi's pass, once.
reset role;
select is(
  public.activate_payment(
    (select provider_ref from public.payments where user_id = '22222222-2222-4222-8222-222222222222'),
    '{"status":"ACCEPTED"}'::jsonb),
  'activated', 'a checked payment activates the pass');
select is(
  public.activate_payment(
    (select provider_ref from public.payments where user_id = '22222222-2222-4222-8222-222222222222'),
    '{"status":"ACCEPTED"}'::jsonb),
  'already', 'a repeated notification changes nothing (idempotent)');
select is(
  (select count(*)::int from public.subscriptions
   where user_id = '22222222-2222-4222-8222-222222222222'
     and ends_at between now() + interval '6 days 23 hours' and now() + interval '7 days 1 hour'),
  1, 'the 7-day pass lasts 7 days');
select isnt(
  (select receipt_number from public.payments where user_id = '22222222-2222-4222-8222-222222222222'),
  null, 'a paid payment gets a receipt number');
set local role authenticated;
select is((public.use_quota('cover_letters', true) ->> 'allowed')::boolean, true,
  'with a pass, the monthly letter limit no longer applies');
select is((public.use_quota('interview_feedback', true) ->> 'limit')::int, 60,
  'with a pass, 60 interview feedbacks a month');
select lives_ok(
  $$ insert into public.payment_waitlist (user_id, plan, operator) values ('22222222-2222-4222-8222-222222222222', 'month', 'wave') $$,
  'a user can join the waiting list');
select throws_ok(
  $$ insert into public.payment_waitlist (user_id, plan) values ('11111111-1111-4111-8111-111111111111', 'month') $$,
  '42501', null, 'nobody can put someone else on the waiting list');

-- ── As Aya ──
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is((select notes from public.applications limit 1), null, 'Aya''s application was not modified by Koffi');
select is_empty($$ select 1 from public.payment_waitlist $$, 'Aya cannot see Koffi''s waiting list entry');
select is_empty(
  $$ select target_roles, salary_expectation_fcfa from public.profiles where user_id = '22222222-2222-4222-8222-222222222222' $$,
  'Aya cannot read Koffi''s search preferences');
select is((select cardinality(target_roles) from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  0, 'Koffi could not change Aya''s search preferences');
select is((select count(*)::int from public.messages), 1, 'Aya reads her own messages');
select ok(
  exists (select 1 from public.match_jobs('11111111-1111-4111-8111-111111111111', 200)
          where job_id = '44444444-4444-4444-8444-444444444444'),
  'Aya gets the offers closest to her profile');
update public.applications set status_changed_at = now() - interval '3 days';
update public.applications set status = 'sent', sent_at = now();
select ok(
  (select status_changed_at > now() - interval '1 minute' from public.applications limit 1),
  'changing the status of an application records when it changed');

-- ── External offers: private to their author ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$
  insert into public.jobs (id, source_id, external_id, title, owner_id, contact, expires_at, embedding)
  values ('77777777-7777-4777-8777-777777777777',
    (select id from public.job_sources where kind = 'user_shared' and name = 'Offres ajoutées par les utilisateurs'),
    'ext-1', 'Comptable (offre vue sur Facebook)', '11111111-1111-4111-8111-111111111111', 'rh@exemple.ci',
    now() + interval '30 days', array_fill(0.03125::real, array[1024])::extensions.vector)
$$, 'a user can add a private external offer');
select ok(exists (select 1 from public.jobs where id = '77777777-7777-4777-8777-777777777777'), 'the author sees her external offer');
select throws_ok($$
  insert into public.jobs (source_id, external_id, title, owner_id)
  values ((select id from public.job_sources where kind = 'user_shared' and name = 'Offres ajoutées par les utilisateurs'),
    'ext-2', 'Offre au nom d''un autre', '22222222-2222-4222-8222-222222222222')
$$, '42501', null, 'a user cannot add an offer in someone else''s name');
select throws_ok($$
  insert into public.jobs (source_id, external_id, title)
  values ('33333333-3333-4333-8333-333333333333', 'ext-3', 'Offre dans le catalogue')
$$, '42501', null, 'a user cannot add an offer to the public catalogue');
select is(
  (select count(*)::int from public.match_jobs('11111111-1111-4111-8111-111111111111', 50, array['77777777-7777-4777-8777-777777777777']::uuid[])),
  1, 'the author gets a score on her external offer');
select is(((public.use_quota('external_offers', true)) ->> 'limit')::int, 10, 'the free plan allows 10 external offers a month');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select is_empty($$ select 1 from public.jobs where id = '77777777-7777-4777-8777-777777777777' $$, 'nobody else can read an external offer');
update public.jobs set title = 'Piraté' where id = '77777777-7777-4777-8777-777777777777';
delete from public.jobs where id = '77777777-7777-4777-8777-777777777777';
reset role;
select is((select title from public.jobs where id = '77777777-7777-4777-8777-777777777777'),
  'Comptable (offre vue sur Facebook)', 'nobody else can change or delete an external offer');
select is(
  (select count(*)::int from public.match_jobs('11111111-1111-4111-8111-111111111111', 200, null) m
   where m.job_id = '77777777-7777-4777-8777-777777777777'),
  0, 'an external offer is never recommended in the catalogue');

-- ── Applicant counts ("Candidat précoce"): numbers only ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select is(
  (select applicants from public.job_applicant_counts(array['44444444-4444-4444-8444-444444444444']::uuid[])),
  1, 'a user sees how many people applied to an offer (a number, not who)');
reset role;
set local role anon;
select throws_ok($$ select * from public.job_applicant_counts(array['44444444-4444-4444-8444-444444444444']::uuid[]) $$,
  '42501', null, 'anonymous visitors cannot count applicants');

-- ── Saved filters: private, capped by plan ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$
  insert into public.saved_filters (name, filters) values
    ('Comptable Abidjan', '{"q":"comptable","ville":"Abidjan"}'),
    ('CDI', '{"contrat":"CDI"}'), ('Stage', '{"contrat":"Stage"}'),
    ('Bouaké', '{"ville":"Bouaké"}'), ('Récent', '{"recent":"7j"}')
$$, 'a free user can save 5 filters');
select throws_ok($$ insert into public.saved_filters (name, filters) values ('Sixième', '{}') $$,
  'P0001', 'saved_filters_limit', 'a 6th filter is refused on the free plan');
select throws_ok($$ insert into public.saved_filters (user_id, name, filters)
  values ('22222222-2222-4222-8222-222222222222', 'Pour Koffi', '{}') $$,
  '42501', null, 'nobody can save a filter for someone else');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select is_empty($$ select 1 from public.saved_filters $$, 'Koffi cannot see Aya''s filters');
update public.saved_filters set name = 'Piraté';
delete from public.saved_filters;
reset role;
select is((select count(*)::int from public.saved_filters where user_id = '11111111-1111-4111-8111-111111111111' and name <> 'Piraté'),
  5, 'nobody else can rename or delete a filter');
insert into public.subscriptions (user_id, plan, starts_at, ends_at)
  values ('11111111-1111-4111-8111-111111111111', 'week', now() - interval '1 hour', now() + interval '6 days');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ insert into public.saved_filters (name, filters) values ('Sixième', '{}') $$,
  'a pass allows more filters');
reset role;
delete from public.subscriptions where user_id = '11111111-1111-4111-8111-111111111111' and plan = 'week' and starts_at > now() - interval '2 hours';

-- ── M4 · Companies: recruiters see only their own; verification by admins only ──
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bintou@test.local', '{"full_name":"Bintou"}'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'moussa@test.local', '{"full_name":"Moussa"}'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'admin@test.local', '{"full_name":"Admin"}'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'awa@test.local', '{"full_name":"Awa"}');
update public.profiles set role = 'admin' where user_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ select public.register_company('Ma boîte', null, null, null, null, null, null, null, null) $$,
  'P0001', 'candidate_account', 'a candidate with a CV cannot become a recruiter');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","aal":"aal2"}', true);
select is(public.register_company('Ébène Distribution', 'Commerce', '11-50', 'Abidjan', 'https://ebene.example', null, 'Bintou Traoré', '+2250708123456', 'DRH'),
  'ebene-distribution', 'a new account registers its company');
select is((select status from public.companies where slug = 'ebene-distribution'), 'pending',
  'a new company waits for verification');
select throws_ok($$ update public.companies set status = 'verified' where slug = 'ebene-distribution' $$,
  '42501', null, 'a recruiter cannot verify her own company');
select lives_ok($$ update public.companies set description = 'Distribution de produits frais.' where slug = 'ebene-distribution' $$,
  'the owner can edit her company');
select throws_ok($$ select public.admin_set_company_status((select id from public.companies where slug = 'ebene-distribution'), 'verified') $$,
  '42501', null, 'only admins decide on a company');
select lives_ok($$ insert into public.company_invitations (company_id, email, invited_by)
  values ((select id from public.companies where slug = 'ebene-distribution'), 'awa@test.local', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  'the owner can invite a colleague');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated","aal":"aal2"}', true);
select is(public.register_company('Ebene distribution', null, null, null, null, null, null, null, null),
  'ebene-distribution-2', 'two companies never share a slug');
select is_empty($$ select 1 from public.companies where slug = 'ebene-distribution' $$,
  'a recruiter cannot see another company still in verification');
select is_empty($$ select 1 from public.company_invitations $$, 'nor its invitations');
update public.companies set description = 'Piraté' where slug = 'ebene-distribution';
reset role;
select is((select description from public.companies where slug = 'ebene-distribution'),
  'Distribution de produits frais.', 'nobody else can edit a company');
select is((select role from public.profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'recruiter', 'registering sets the recruiter role on the server');

set local role anon;
select is_empty($$ select 1 from public.companies where slug in ('ebene-distribution', 'ebene-distribution-2') $$,
  'visitors see no company before verification');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select public.admin_set_company_status((select id from public.companies where slug = 'ebene-distribution'), 'verified') $$,
  'an admin verifies a company');
select throws_ok($$ select public.admin_set_company_status((select id from public.companies where slug = 'ebene-distribution-2'), 'rejected', '') $$,
  '22023', null, 'a rejection needs a reason');

reset role;
set local role anon;
select is((select count(*)::int from public.companies where slug in ('ebene-distribution', 'ebene-distribution-2')), 1,
  'visitors see verified companies only');

reset role;
select set_config('test.invite', (select token from public.company_invitations where email = 'awa@test.local'), true);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ select public.accept_company_invitation(current_setting('test.invite')) $$,
  'P0001', 'invalid_invitation', 'an invitation only works for its e-mail address');
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","aal":"aal2"}', true);
select is(public.accept_company_invitation(current_setting('test.invite')),
  (select id from public.companies where slug = 'ebene-distribution'), 'the invited colleague joins the company');
select is((select count(*)::int from public.company_members), 2, 'members see their team');

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated","aal":"aal2"}', true);
update public.companies set name = 'Ébène Distribution SA' where slug = 'ebene-distribution';
select is((select status from public.companies where slug = 'ebene-distribution'), 'pending',
  'renaming a verified company sends it back to verification');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","aal":"aal2"}', true);
delete from public.company_members where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
reset role;
select is((select count(*)::int from public.company_members where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 1,
  'a member cannot remove the owner');
delete from public.company_members where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is((select role from public.company_members where user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'), 'owner',
  'when the owner leaves, the next member becomes owner');
select is((select role from public.profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'candidate',
  'a removed member loses the recruiter role');
delete from public.company_members where user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
select is_empty($$ select 1 from public.companies where slug = 'ebene-distribution-2' $$,
  'a company left without members is deleted');

-- ── M5 · Recruiter offers: drafts stay inside the company, fees are blocked ──
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'esther@test.local', '{"full_name":"Esther"}'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'fabrice@test.local', '{"full_name":"Fabrice"}');
update public.profiles set role = 'recruiter'
  where user_id in ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'ffffffff-ffff-4fff-8fff-ffffffffffff');
insert into public.companies (id, name, slug, status) values
  ('e0000000-0000-4000-8000-000000000001', 'Société Verte', 'societe-verte', 'verified'),
  ('f0000000-0000-4000-8000-000000000001', 'Société Neuve', 'societe-neuve', 'pending');
insert into public.company_members (company_id, user_id, role) values
  ('e0000000-0000-4000-8000-000000000001', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'owner'),
  ('f0000000-0000-4000-8000-000000000001', 'ffffffff-ffff-4fff-8fff-ffffffffffff', 'owner');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ insert into public.jobs (id, source_id, external_id, title, company_id, description, status, trust_score)
  values ('e1000000-0000-4000-8000-000000000001',
          (select id from public.job_sources where kind = 'recruiter'), 'x', 'Magasinier',
          'e0000000-0000-4000-8000-000000000001',
          'Frais de dossier de 5 000 FCFA à payer avant l''entretien. Poste de magasinier à Yopougon.',
          'published', 100) $$,
  'a recruiter creates an offer for her company');
select is((select status || '/' || trust_score || '/' || company from public.jobs where id = 'e1000000-0000-4000-8000-000000000001'),
  'draft/50/Société Verte', 'a new offer is always a draft, whatever the client sends');
select throws_ok($$ update public.jobs set status = 'published' where id = 'e1000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'a recruiter cannot publish by hand');
select throws_ok($$ select public.submit_job('e1000000-0000-4000-8000-000000000001') $$,
  'P0001', 'job_fees', 'an offer asking candidates for fees cannot be submitted');
update public.jobs set description = 'Poste de magasinier à Yopougon : réception, rangement et inventaire du stock, en équipe.'
  where id = 'e1000000-0000-4000-8000-000000000001';
select is(public.submit_job('e1000000-0000-4000-8000-000000000001'), 'published',
  'a verified company publishes directly');

select set_config('request.jwt.claims', '{"sub":"ffffffff-ffff-4fff-8fff-ffffffffffff","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ insert into public.jobs (id, source_id, external_id, title, company_id, description)
  values ('f1000000-0000-4000-8000-000000000001',
          (select id from public.job_sources where kind = 'recruiter'), 'x', 'Comptable',
          'f0000000-0000-4000-8000-000000000001',
          'Comptable confirmé pour la tenue des comptes, les déclarations fiscales et le reporting mensuel.') $$,
  'another recruiter creates an offer');
select is(public.submit_job('f1000000-0000-4000-8000-000000000001'), 'submitted',
  'a company in verification waits for an admin');
select throws_ok($$ select public.submit_job('e1000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'nobody submits another company''s offer');
update public.jobs set title = 'Piraté' where id = 'e1000000-0000-4000-8000-000000000001';
select throws_ok($$ select public.admin_set_job_status('f1000000-0000-4000-8000-000000000001', 'published') $$,
  '42501', null, 'a recruiter cannot moderate offers');

select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated","aal":"aal2"}', true);
select is((select title from public.jobs where id = 'e1000000-0000-4000-8000-000000000001'), 'Magasinier',
  'another recruiter cannot edit the offer');
select is_empty($$ select 1 from public.jobs where id = 'f1000000-0000-4000-8000-000000000001' $$,
  'a recruiter cannot see another company''s unpublished offer');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select isnt_empty($$ select 1 from public.jobs where id = 'e1000000-0000-4000-8000-000000000001' $$,
  'candidates see a published company offer');
select is_empty($$ select 1 from public.jobs where id = 'f1000000-0000-4000-8000-000000000001' $$,
  'candidates do not see an offer waiting for moderation');
select lives_ok($$ select public.record_job_view('e1000000-0000-4000-8000-000000000001') $$,
  'a candidate''s view is counted');

reset role;
set local role anon;
select is((select count(*)::int from public.jobs where company_id in
  ('e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001')), 1,
  'visitors see published company offers only');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ select public.admin_set_job_status('f1000000-0000-4000-8000-000000000001', 'published') $$,
  'P0001', 'company_not_verified', 'an offer of an unverified company cannot be published');
select lives_ok($$ select public.admin_set_job_status('f1000000-0000-4000-8000-000000000001', 'rejected', 'Entreprise à vérifier') $$,
  'an admin rejects an offer with a reason');

select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated","aal":"aal2"}', true);
select is((select views_count from public.jobs where id = 'e1000000-0000-4000-8000-000000000001'), 1,
  'the recruiter sees the views of her offer');
select lives_ok($$ select public.recruiter_job_action('e1000000-0000-4000-8000-000000000001', 'close') $$,
  'a recruiter closes her offer');
delete from public.jobs where id = 'e1000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select is_empty($$ select 1 from public.jobs where id = 'e1000000-0000-4000-8000-000000000001' $$,
  'a closed offer leaves the catalogue');
reset role;
select is((select status from public.jobs where id = 'e1000000-0000-4000-8000-000000000001'), 'closed',
  'a closed offer cannot be deleted (its history stays)');
select is((select rejection_reason from public.jobs where id = 'f1000000-0000-4000-8000-000000000001'), 'Entreprise à vérifier',
  'the rejection reason is kept for the recruiter');

-- ── M5 · Applying through JobRadar: the recruiter sees only what was shared ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated","aal":"aal2"}', true);
insert into public.jobs (id, source_id, external_id, title, company_id, description, apply_mode, questions)
values ('e2000000-0000-4000-8000-000000000001', (select id from public.job_sources where kind = 'recruiter'), 'x',
        'Caissière', 'e0000000-0000-4000-8000-000000000001',
        'Caissière pour notre magasin de Cocody : encaissements, accueil des clients et tenue de la caisse.',
        'jobradar', '["Quand peux-tu commencer ?"]');
select is(public.submit_job('e2000000-0000-4000-8000-000000000001'), 'published', 'an offer with a question is published');
select throws_ok($$ select public.apply_via_jobradar('e2000000-0000-4000-8000-000000000001', array['Lundi']) $$,
  '42501', null, 'a recruiter cannot apply');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ select public.apply_via_jobradar('e2000000-0000-4000-8000-000000000001', '{}') $$,
  'P0001', 'answers_invalid', 'every question of the offer needs an answer');
select throws_ok($$ select public.apply_via_jobradar('f1000000-0000-4000-8000-000000000001', '{}') $$,
  'P0001', 'job_not_open', 'nobody applies to an unpublished offer');
select lives_ok($$ select public.apply_via_jobradar('e2000000-0000-4000-8000-000000000001', array['Dès lundi']) $$,
  'a candidate applies through JobRadar');
select throws_ok($$ select public.apply_via_jobradar('e2000000-0000-4000-8000-000000000001', array['Dès lundi']) $$,
  'P0001', 'already_applied', 'a candidate applies only once');
select is((select channel || '/' || status || '/' || recruiter_stage from public.applications
  where job_id = 'e2000000-0000-4000-8000-000000000001'), 'jobradar/sent/new', 'the application is marked as sent through JobRadar');
select throws_ok($$ update public.applications set recruiter_stage = 'hired' where job_id = 'e2000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'a candidate cannot change the recruiter''s stage');
select is_empty($$ select 1 from public.inbound_applications $$, 'a candidate cannot read the recruiter''s side');

select set_config('request.jwt.claims', '{"sub":"ffffffff-ffff-4fff-8fff-ffffffffffff","role":"authenticated","aal":"aal2"}', true);
select is_empty($$ select 1 from public.inbound_applications $$, 'another company cannot see the application');

select set_config('request.jwt.claims', '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated","aal":"aal2"}', true);
select is((select answers -> 0 ->> 'answer' from public.inbound_applications where job_id = 'e2000000-0000-4000-8000-000000000001'),
  'Dès lundi', 'the recruiter reads the answers to her questions');
select ok((select cv is not null from public.inbound_applications where job_id = 'e2000000-0000-4000-8000-000000000001'),
  'the recruiter reads the shared CV');
select throws_ok($$ update public.inbound_applications set cv = '{}' where job_id = 'e2000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'the recruiter cannot change what the candidate shared');
select throws_ok($$ update public.inbound_applications set status = 'interview' where job_id = 'e2000000-0000-4000-8000-000000000001' $$,
  'P0001', 'interview_date_required', 'an interview needs a date');
select lives_ok($$ update public.inbound_applications set status = 'interview', interview_at = now() + interval '3 days',
  interview_place = 'Cocody, Riviera 2', note = 'Bon profil' where job_id = 'e2000000-0000-4000-8000-000000000001' $$,
  'the recruiter invites the candidate to an interview');
select lives_ok($$ insert into public.recruiter_messages (inbound_id, sender_id, body, template)
  select id, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Bonjour, nous t''invitons en entretien.', 'interview'
  from public.inbound_applications where job_id = 'e2000000-0000-4000-8000-000000000001' $$,
  'the recruiter sends a message');

select set_config('request.jwt.claims', '{"sub":"ffffffff-ffff-4fff-8fff-ffffffffffff","role":"authenticated","aal":"aal2"}', true);
select throws_ok(format($$ insert into public.recruiter_messages (inbound_id, sender_id, body) values (%L, %L, 'Spam') $$,
  (select id from public.inbound_applications where job_id = 'e2000000-0000-4000-8000-000000000001'),
  'ffffffff-ffff-4fff-8fff-ffffffffffff'), '42501', null, 'another company cannot write on this application');

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is((select status || '/' || recruiter_stage || '/' || interview_place from public.applications
  where job_id = 'e2000000-0000-4000-8000-000000000001'), 'interview/interview/Cocody, Riviera 2',
  'the candidate sees "Entretien proposé" with the place');
select is((select count(*)::int from public.recruiter_messages m join public.applications a on a.id = m.application_id
  where a.job_id = 'e2000000-0000-4000-8000-000000000001'), 1, 'the candidate reads the recruiter''s message on her application');
select lives_ok($$ update public.recruiter_messages set read_at = now() $$, 'the candidate marks it read');
select throws_ok($$ update public.recruiter_messages set body = 'Changé' $$, '42501', null, 'the candidate cannot change a message');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select is_empty($$ select 1 from public.recruiter_messages $$, 'other candidates never see the message');

-- ── Anonymous ──
reset role;
set local role anon;
select throws_ok($$ select description from public.jobs $$, '42501', null, 'anonymous visitors cannot read offer details');
select is_empty($$ select 1 from public.jobs where company_id is null $$, 'anonymous visitors cannot list the catalogue');
select is((select count(*)::int from public.plans), 3, 'anonymous visitors can read the price list');
select is((select count(*)::int from public.cv_templates where tier = 'free'), 6, 'anonymous visitors see the 6 free templates on the pricing page');
reset role;
update public.cv_documents set template = 'prestige' where kind = 'improved' and user_id = '11111111-1111-4111-8111-111111111111';
select is((select usage_count from public.cv_templates where slug = 'prestige'), 1, 'choosing a template counts one use');
set local role anon;
select throws_ok($$ select 1 from public.cv_documents $$, '42501', null, 'anonymous visitors cannot read CVs directly');
select is(public.shared_cv('shareAyaValid0123456789abcdefghijklmnopqrstu') ->> 'status', 'ok', 'a shared CV opens with its link');
select is(public.shared_cv('shareAyaValid0123456789abcdefghijklmnopqrstu') #>> '{cv,identity,fullName}', 'Aya', 'the shared CV shows its content');
select is(public.shared_cv('shareAyaValid0123456789abcdefghijklmnopqrstu') #>> '{cv,identity,phone}', null, 'hidden contact details are never sent');
select is(public.shared_cv('shareAyaOld0123456789abcdefghijklmnopqrstuvwx') ->> 'status', 'expired', 'an expired link no longer opens');
select is(public.shared_cv('nobodyknowsthis0123456789abcdefghijklmnopq') ->> 'status', 'expired', 'an unknown link opens nothing');

-- ── Contact messages (M11): anyone sends, only admins read ──
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select lives_ok($$ insert into public.contact_messages (name, contact, topic, message) values ('Visiteur', 'visiteur@example.com', 'autre', 'Bonjour, une question sur JobRadar.') $$,
  'a visitor can send a contact message');
select throws_ok($$ select count(*) from public.contact_messages $$, '42501', null, 'a visitor cannot read contact messages');
select throws_ok($$ insert into public.contact_messages (user_id, name, contact, topic, message) values ('11111111-1111-4111-8111-111111111111', 'Faux', 'faux@example.com', 'autre', 'Message au nom d''un autre.') $$,
  '42501', null, 'a visitor cannot send a message in someone else''s name');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is((select count(*)::int from public.contact_messages), 0, 'a user cannot read contact messages');

-- ── M10 · Back-office roles, suspension, flags, testimonials ──
reset role;
update public.profiles set role = 'support' where user_id = '22222222-2222-4222-8222-222222222222';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select * from public.admin_users() $$, 'support can list users');
select is((select count(*)::int from public.contact_messages), 1, 'support reads contact messages');
select throws_ok($$ select public.admin_set_role('11111111-1111-4111-8111-111111111111', 'admin') $$,
  '42501', null, 'support cannot give a role');
select throws_ok($$ select public.admin_set_suspended('11111111-1111-4111-8111-111111111111', true) $$,
  '42501', null, 'support cannot suspend an account');
select throws_ok($$ select * from public.admin_team() $$, '42501', null, 'support cannot see the team e-mails');
select lives_ok($$ update public.feature_flags set enabled = false where key = 'signups_open' $$,
  'an update of a flag by support runs');
select is((select enabled from public.feature_flags where key = 'signups_open'), true,
  '... but changes nothing');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select public.admin_set_role('22222222-2222-4222-8222-222222222222', 'viewer') $$,
  'an admin gives a back-office role');
select is((select role from public.admin_team() where user_id = '22222222-2222-4222-8222-222222222222'), 'viewer',
  'the team list shows the new member and role');
select throws_ok($$ select public.admin_set_role('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'candidate') $$,
  '22023', null, 'an admin cannot change her own role');
select lives_ok($$ select public.admin_set_suspended('11111111-1111-4111-8111-111111111111', true) $$,
  'an admin suspends an account');
select is((select count(*)::int from public.audit_log where action in ('team.role_changed', 'user.suspended')), 2,
  'role changes and suspensions are journalised');
select lives_ok($$ insert into public.testimonials (full_name, quote, consent_at) values ('Awa', 'Radar m’a aidée à refaire mon CV.', current_date) $$,
  'an admin records a testimonial');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select ok((select count(*) from public.audit_log) > 0, 'a viewer reads the journal');
select throws_ok($$ select public.log_admin_action('job.hidden', 'x') $$, '42501', null, 'a viewer cannot write in the journal');

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.testimonials), 0, 'an unpublished testimonial stays hidden');
select ok((select count(*) from public.feature_flags) >= 2, 'visitors read the feature flags');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ update public.profiles set suspended_at = null $$, '42501', null, 'a user cannot lift her own suspension');

-- ── Test account flag: set by the service role only ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ update public.profiles set is_test = true where user_id = '11111111-1111-4111-8111-111111111111' $$,
  '42501', null, 'a user cannot mark her account as a test account');

-- ── M10 part 2 · Moderators moderate; plans, payments and system for admins only ──
reset role;
update public.profiles set role = 'moderator' where user_id = '22222222-2222-4222-8222-222222222222';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select public.admin_overview() $$, 'a moderator sees the dashboard');
select is((select public.admin_overview()->>'revenue_30d_fcfa'), null, '... without the money');
select throws_ok($$ select * from public.admin_payments() $$, '42501', null, 'a moderator cannot read payments');
select throws_ok($$ select public.admin_update_plan('week', 'Pass', 1, 7, null, '{}', '[]', true, false, 1) $$,
  '42501', null, 'a moderator cannot change a plan');
select throws_ok($$ select public.admin_system() $$, '42501', null, 'a moderator cannot read the system status');
select ok((select count(*) from public.companies) >= 1, 'a moderator reads the companies to verify');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select * from public.admin_payments() $$, 'an admin reads payments');
select throws_ok($$ select public.admin_update_plan('free', 'Gratuit', 500, null, null, '{}', '[]', true, false, 0) $$,
  '22023', null, 'the free plan stays free');
select throws_ok($$ select public.admin_update_plan('week', 'Pass 7 jours', 1000, 7, null, '{"unknown_quota": 3}', '[]', true, false, 1) $$,
  '22023', null, 'an unknown quota is refused');
select lives_ok($$ select public.admin_update_plan('week', 'Pass 7 jours', 1500, 7, 'Une semaine', '{"agent_messages_per_day": 300}', '[]', true, false, 1) $$,
  'an admin changes a price');
select is((select amount_fcfa from public.plans where code = 'week'), 1500, 'the new price is saved');
select is((select count(*)::int from public.audit_log where action = 'plan.updated'), 1, 'the price change is journalised');
select lives_ok($$ select public.admin_system() $$, 'an admin reads the system status');

-- ── M10 part 3 · Waiting list, compliance and announcements ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$ select * from public.admin_waitlist() $$, '42501', null, 'a candidate cannot read the waiting list');
select throws_ok($$ select public.admin_compliance() $$, '42501', null, 'a candidate cannot read the compliance figures');
select lives_ok($$ select public.record_data_export() $$, 'a data export is recorded');
select is((select count(*)::int from public.audit_log where action = 'account.exported'), 0,
  '... and a candidate cannot read the journal');
select throws_ok($$ insert into public.announcements (message, ends_at) values ('Bonjour tout le monde', now() + interval '1 day') $$,
  '42501', null, 'a candidate cannot publish an announcement');

reset role;
select is((select actor_id from public.audit_log where action = 'account.exported' limit 1), null,
  'the export line names nobody');
insert into public.announcements (message, starts_at, ends_at)
  values ('Annonce terminée', now() - interval '2 days', now() - interval '1 day');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select * from public.admin_waitlist() $$, 'an admin reads the waiting list');
select is((select (public.admin_compliance()->>'exported_30d')::int), 1, 'an admin counts the data exports');
select lives_ok($$ insert into public.announcements (message, tone, ends_at)
  values ('Les paiements ouvrent bientôt', 'warning', now() + interval '3 days') $$, 'an admin publishes an announcement');
select is((select count(*)::int from public.audit_log where action = 'announcement.created' and meta->>'tone' = 'warning'), 1,
  'the announcement is journalised');
select throws_ok($$ insert into public.announcements (message, ends_at, link_href, link_label)
  values ('Lien externe interdit', now() + interval '1 day', 'https://exemple.com', 'Voir') $$,
  '23514', null, 'an announcement links only inside the site');

reset role;
set local role anon;
select is((select count(*)::int from public.announcements), 1, 'visitors only see the live announcement');

-- ── M6 · Notification centre: own rows only, read_at is the only thing a user changes ──
reset role;
insert into public.notifications (user_id, kind, title, url, dedupe_key) values
  ('11111111-1111-4111-8111-111111111111', 'new_job', 'Nouvelle offre pour Aya', '/offres', 'test:aya'),
  ('22222222-2222-4222-8222-222222222222', 'reminder', 'Relance pour Koffi', '/candidatures', 'test:koffi');
select throws_ok($$ insert into public.notifications (user_id, kind, title, url)
  values ('11111111-1111-4111-8111-111111111111', 'alert', 'Lien externe', '//exemple.com') $$,
  '23514', null, 'a notification links only inside the app');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select is((select count(*)::int from public.notifications where user_id <> '11111111-1111-4111-8111-111111111111'), 0,
  'a user only sees her own notifications');
select is((select count(*)::int from public.notifications where dedupe_key = 'test:aya'), 1, '... including the new one');
select throws_ok($$ insert into public.notifications (user_id, kind, title)
  values ('11111111-1111-4111-8111-111111111111', 'alert', 'Fausse alerte') $$,
  '42501', null, 'a user cannot write a notification');
select throws_ok($$ update public.notifications set title = 'Modifié' $$,
  '42501', null, 'a user cannot change the text of a notification');
update public.notifications set read_at = now();
select is((select count(*)::int from public.notifications where read_at is null), 0, 'a user marks her notifications read');
reset role;
select is((select count(*)::int from public.notifications
  where user_id = '22222222-2222-4222-8222-222222222222' and read_at is null), 1,
  '... without touching anyone else''s');
-- ── M6 part 2 · Saved-search alerts stay private ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
-- Aya already has the 5 filters of the free plan (earlier tests): one becomes an alert.
reset role;
create temp table m6_alert as
  select id from public.saved_filters where user_id = '11111111-1111-4111-8111-111111111111' limit 1;
grant select on m6_alert to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ update public.saved_filters set alert_frequency = 'daily' where id = (select id from m6_alert) $$,
  'a user turns a saved search into an alert');
select throws_ok($$ update public.saved_filters set alert_frequency = 'hourly' where id = (select id from m6_alert) $$,
  '23514', null, 'an unknown alert frequency is refused');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal2"}', true);
update public.saved_filters set alert_frequency = 'off' where id = (select id from m6_alert);
reset role;
select is((select alert_frequency from public.saved_filters where id = (select id from m6_alert)), 'daily',
  'another user cannot change someone''s alert');
-- ── Account deletion: Aya deletes her account, everything cascades, Koffi is untouched ──
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$ select public.delete_my_account() $$, 'a user can delete her own account');
reset role;
select is(
  (select count(*)::int from public.applications where user_id = '11111111-1111-4111-8111-111111111111')
  + (select count(*)::int from public.messages where conversation_id = '55555555-5555-4555-8555-555555555555')
  + (select count(*)::int from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'),
  0, 'all of Aya''s data is deleted with her account');
select is(
  (select count(*)::int from auth.users where id = '22222222-2222-4222-8222-222222222222'),
  1, 'other accounts are untouched');

-- ── Two-step level: staff rights need it in the database, not only in the pages ──
reset role;
insert into auth.users (id, email) values ('99999999-9999-4999-8999-999999999999', 'two-step@test.local');
update public.profiles set role = 'admin' where user_id = '99999999-9999-4999-8999-999999999999';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal1"}', true);
select is((select private.is_admin()), false, 'an admin without the second step has no admin rights');
select throws_ok($$ select public.admin_team() $$, '42501', 'admins only', 'admin functions refuse aal1');
select throws_ok($$ select public.log_admin_action('test.action', null, '{}') $$, '42501', 'staff only', 'staff functions refuse aal1');
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal2"}', true);
select is((select private.is_admin()), true, 'the same admin has rights after the second step');
reset role;
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'jobs'
  and cmd in ('INSERT', 'UPDATE', 'DELETE')), 3, 'one write policy per action on jobs');
select has_index('public', 'feature_flags', 'feature_flags_updated_by_idx', 'foreign key is indexed');


-- ── Dashboard over a period ──
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal2"}', true);
select is(jsonb_array_length(public.admin_dashboard(current_date - 6, current_date)->'series'), 7,
  'one point per day of the period');
select ok((public.admin_dashboard(current_date, current_date)->'previous'->>'revenue') is not null,
  'an admin sees the money of the previous period');
select throws_ok($$ select public.admin_dashboard(current_date, current_date - 1) $$, '22023', null,
  'a reversed period is refused');
select throws_ok($$ select public.admin_dashboard(current_date - 400, current_date) $$, '22023', null,
  'a period longer than a year is refused');
select set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$ select public.admin_dashboard(current_date, current_date) $$, '42501', null,
  'the dashboard needs the second step');
reset role;

select * from finish();
rollback;
