/**
 * Profile completeness (M2): ten items worth 10 % each. The photo is optional and
 * does not count. Below 80 % the home screen asks the user to complete the search.
 */

export type CompletenessInput = {
  full_name: string | null;
  phone: string | null;
  city: string | null;
  mobility: string | null;
  target_roles: string[] | null;
  contract_types: string[] | null;
  salary_expectation_fcfa: number | null;
  salary_max_fcfa: number | null;
  availability: string | null;
  education_level: string | null;
  years_experience: number | null;
  hasCv: boolean;
};

export type CompletenessItem = {
  key: string;
  label: string;
  done: boolean;
  href: string;
};

export const COMPLETE_ENOUGH = 80;

export function profileCompleteness(p: CompletenessInput) {
  const items: CompletenessItem[] = [
    {
      key: "name",
      label: "Ton nom",
      done: !!p.full_name?.trim(),
      href: "/profil/informations",
    },
    {
      key: "phone",
      label: "Ton téléphone",
      done: !!p.phone,
      href: "/profil/informations",
    },
    { key: "cv", label: "Ton CV", done: p.hasCv, href: "/onboarding/cv" },
    {
      key: "roles",
      label: "Le poste que tu cherches",
      done: (p.target_roles ?? []).length > 0,
      href: "/profil/recherche",
    },
    {
      key: "contracts",
      label: "Les contrats souhaités",
      done: (p.contract_types ?? []).length > 0,
      href: "/profil/recherche",
    },
    {
      key: "place",
      label: "Ta ville et ta mobilité",
      done: !!p.city?.trim() && !!p.mobility,
      href: "/profil/recherche",
    },
    {
      key: "salary",
      label: "Ton salaire attendu",
      done: p.salary_expectation_fcfa !== null || p.salary_max_fcfa !== null,
      href: "/profil/recherche",
    },
    {
      key: "availability",
      label: "Ta disponibilité",
      done: !!p.availability,
      href: "/profil/recherche",
    },
    {
      key: "education",
      label: "Ton niveau d’études",
      done: !!p.education_level,
      href: "/profil/recherche",
    },
    {
      key: "experience",
      label: "Tes années d’expérience",
      done: p.years_experience !== null,
      href: "/profil/recherche",
    },
  ];
  const done = items.filter((i) => i.done).length;
  return {
    percent: Math.round((done / items.length) * 100),
    missing: items.filter((i) => !i.done),
  };
}

/** "Aya Koné (démo)" → "AK". */
export function initials(name: string | null | undefined): string {
  const words = (name ?? "")
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "?";
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : "";
  return (first + last).toLocaleUpperCase("fr");
}
