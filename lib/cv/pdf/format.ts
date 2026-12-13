import type { CvExperience } from "../schema";

const SHORT_MONTHS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

/** "2021-03" → "mars 2021"; "2019" → "2019". */
export function formatYearMonth(ym: string): string {
  const [year, month] = ym.split("-");
  return month ? `${SHORT_MONTHS[Number(month) - 1]} ${year}` : year!;
}

/** "mars 2021 – aujourd'hui". */
export function formatPeriod(
  job: Pick<CvExperience, "start" | "end" | "current">,
): string {
  if (!job.start) return "";
  const end =
    job.current || !job.end ? "aujourd’hui" : formatYearMonth(job.end);
  return `${formatYearMonth(job.start)} – ${end}`;
}

/** "+2250708123456" → "+225 07 08 12 34 56"; other numbers are left as written. */
export function formatPhone(phone: string): string {
  const m = phone
    .replace(/\s/g, "")
    .match(/^\+225(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return m ? `+225 ${m.slice(1).join(" ")}` : phone;
}

/** "Aya Koné" → "CV-Aya-Kone.pdf" (ASCII only, safe in a download header). */
export function pdfFileName(fullName: string | null): string {
  const slug = (fullName ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug ? `CV-${slug}.pdf` : "CV-JobRadar.pdf";
}

export const CV_TEMPLATES = ["clair", "moderne", "compact", "premier"] as const;
export type CvTemplate = (typeof CV_TEMPLATES)[number];
export const TEMPLATE_LABELS: Record<CvTemplate, string> = {
  clair: "Clair",
  moderne: "Moderne",
  compact: "Compact",
  premier: "Premier emploi",
};
export const TEMPLATE_HINTS: Record<CvTemplate, string> = {
  clair: "Sobre et aéré : convient à tous les postes.",
  moderne: "Bandeau bleu nuit, pour sortir du lot.",
  compact: "Tout tient sur une page dense : pour les parcours riches.",
  premier: "Formation en tête : idéal pour un premier emploi ou un stage.",
};
/** Templates reserved to pass holders (shown with a "Pass" badge). */
export const PREMIUM_TEMPLATES: readonly CvTemplate[] = ["compact"];
export const isPremiumTemplate = (t: CvTemplate) =>
  PREMIUM_TEMPLATES.includes(t);
export const isCvTemplate = (v: unknown): v is CvTemplate =>
  typeof v === "string" && (CV_TEMPLATES as readonly string[]).includes(v);

export type CvSection =
  | "profil"
  | "experience"
  | "formation"
  | "competences"
  | "langues"
  | "certifications";

const USUAL: CvSection[] = [
  "profil",
  "experience",
  "formation",
  "competences",
  "langues",
  "certifications",
];

/** Section order, shared by the PDF and the on-screen preview. */
export const SECTION_ORDER: Record<CvTemplate, CvSection[]> = {
  clair: USUAL,
  moderne: USUAL,
  compact: USUAL,
  // Education first for a first job or an internship.
  premier: [
    "profil",
    "formation",
    "competences",
    "experience",
    "langues",
    "certifications",
  ],
};
