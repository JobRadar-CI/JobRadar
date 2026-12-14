import type { CvProfile } from "../schema";

/** Every section a CV can show, in the usual order. */
export const SECTION_IDS = [
  "profil",
  "experience",
  "formation",
  "competences",
  "langues",
  "certifications",
  "projets",
  "benevolat",
  "permis",
  "interets",
  "references",
  "libre",
] as const;
export type CvSection = (typeof SECTION_IDS)[number];

export const SECTION_LABELS: Record<CvSection, string> = {
  profil: "Profil",
  experience: "Expérience",
  formation: "Formation",
  competences: "Compétences",
  langues: "Langues",
  certifications: "Certifications",
  projets: "Projets",
  benevolat: "Bénévolat",
  permis: "Permis",
  interets: "Centres d’intérêt",
  references: "Références",
  libre: "Section libre",
};

export const isSection = (v: unknown): v is CvSection =>
  typeof v === "string" && (SECTION_IDS as readonly string[]).includes(v);

/** Short sections that go in the side column of the "sidebar" layouts. */
export const SIDE_SECTIONS: readonly CvSection[] = [
  "competences",
  "langues",
  "certifications",
  "permis",
  "interets",
];

/**
 * Final order: the user's order if any, then the sections it does not mention in the
 * template's order. Hidden sections are removed.
 */
export function orderSections(
  templateOrder: readonly CvSection[],
  userOrder: readonly string[] | null | undefined,
  hidden: readonly string[] = [],
): CvSection[] {
  const base = (userOrder ?? []).filter(isSection);
  const rest = templateOrder.filter((s) => !base.includes(s));
  const all = [...new Set([...base, ...rest])];
  return all.filter((s) => !hidden.includes(s));
}

/** Whether a section has something to show (empty ones never print). */
export function hasContent(profile: CvProfile, section: CvSection): boolean {
  switch (section) {
    case "profil":
      return !!profile.summary;
    case "experience":
      return profile.experiences.length > 0;
    case "formation":
      return profile.education.length > 0;
    case "competences":
      return profile.skills.length > 0;
    case "langues":
      return profile.languages.length > 0;
    case "certifications":
      return profile.certifications.length > 0;
    case "projets":
      return (profile.projects?.length ?? 0) > 0;
    case "benevolat":
      return (profile.volunteering?.length ?? 0) > 0;
    case "permis":
      return (profile.licenses?.length ?? 0) > 0;
    case "interets":
      return (profile.interests?.length ?? 0) > 0;
    case "references":
      return profile.referencesOnRequest === true;
    case "libre":
      return !!profile.custom?.title && (profile.custom.items.length ?? 0) > 0;
  }
}
