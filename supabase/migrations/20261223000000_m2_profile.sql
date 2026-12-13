-- M2 · Full profile and job-search preferences.
-- Every preference is editable by its owner (column grants below) and read by matching.

alter table public.profiles
  add column target_roles text[] not null default '{}'
    check (cardinality(target_roles) <= 3),
  add column contract_types text[] not null default '{}'
    check (contract_types <@ array['CDI', 'CDD', 'Stage', 'Freelance', 'Intérim']::text[]),
  add column remote_ok boolean not null default false,
  add column salary_max_fcfa integer check (salary_max_fcfa >= 0),
  add column available_from date,
  add column avatar_path text check (char_length(avatar_path) <= 200),
  -- Throttles the match refresh after a profile change (at most once a minute).
  add column prefs_updated_at timestamptz,
  add column matches_refreshed_at timestamptz;

alter table public.profiles
  add constraint profiles_salary_range_check
    check (salary_max_fcfa is null or salary_expectation_fcfa is null
           or salary_max_fcfa >= salary_expectation_fcfa);

-- Until now these were free text, never editable in the app: keep what maps to the
-- new choices, clear the rest.
update public.profiles set target_role = left(target_role, 80) where char_length(target_role) > 80;
update public.profiles set target_roles = array[target_role]
  where target_role is not null and char_length(target_role) between 1 and 80;

update public.profiles set mobility = case
    when mobility ~* 'etranger|étranger' then 'etranger'
    when mobility ~* 'toute|partout|national|c[oô]te' then 'cote_ivoire'
    when mobility ~* 'abidjan' then 'abidjan'
    when mobility ~* 'commune' then 'commune'
    else null
  end
  where mobility is not null;
update public.profiles set availability = null
  where availability is not null and availability not in ('immediate', 'one_month', 'date');
update public.profiles set education_level = null
  where education_level is not null
    and education_level not in ('aucun', 'bepc', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat');

alter table public.profiles
  add constraint profiles_mobility_check
    check (mobility in ('commune', 'abidjan', 'cote_ivoire', 'etranger')),
  add constraint profiles_availability_check
    check (availability in ('immediate', 'one_month', 'date')),
  add constraint profiles_education_level_check
    check (education_level in ('aucun', 'bepc', 'bac', 'bac2', 'bac3', 'bac5', 'doctorat')),
  add constraint profiles_target_role_length_check
    check (char_length(target_role) <= 80);

grant update (
  target_roles, contract_types, remote_ok, salary_max_fcfa, available_from,
  avatar_path, prefs_updated_at, matches_refreshed_at
) on public.profiles to authenticated;
