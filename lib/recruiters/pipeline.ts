import { z } from "zod";

/** M5 · The recruiter's pipeline, in hiring order. */
export const STAGES = [
  "new",
  "shortlisted",
  "interview",
  "offer",
  "hired",
  "rejected",
] as const;
export type Stage = (typeof STAGES)[number];
export const stageSchema = z.enum(STAGES);

export const STAGE_LABELS: Record<Stage, string> = {
  new: "Nouveau",
  shortlisted: "Présélectionné",
  interview: "Entretien",
  offer: "Offre",
  hired: "Embauché",
  rejected: "Refusé",
};

export const STAGE_TONES: Record<
  Stage,
  "mint" | "dark" | "warn" | "blue" | "neutral"
> = {
  new: "blue",
  shortlisted: "mint",
  interview: "dark",
  offer: "mint",
  hired: "mint",
  rejected: "neutral",
};

/** Filters of the candidates list (?etape=). */
export const STAGE_FILTERS = [
  { key: "tous", label: "Tous", stages: null },
  { key: "nouveaux", label: "Nouveaux", stages: ["new"] },
  { key: "preselection", label: "Présélection", stages: ["shortlisted"] },
  { key: "entretien", label: "Entretien", stages: ["interview"] },
  { key: "offre", label: "Offre et embauche", stages: ["offer", "hired"] },
  { key: "refuses", label: "Refusés", stages: ["rejected"] },
] as const satisfies ReadonlyArray<{
  key: string;
  label: string;
  stages: readonly Stage[] | null;
}>;
export type StageFilter = (typeof STAGE_FILTERS)[number]["key"];

export function filterStages(key: string | undefined): readonly Stage[] | null {
  return STAGE_FILTERS.find((f) => f.key === key)?.stages ?? null;
}

/** An interview needs a date in the future (at most 90 days) and a place or a link. */
export const interviewSchema = z.object({
  at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choisis une date et une heure.")
    .transform((v) => new Date(`${v}:00Z`)),
  place: z
    .string()
    .trim()
    .min(3, "Indique le lieu ou le lien de l’entretien.")
    .max(200),
});

/** Local Abidjan time (UTC+0) typed in a datetime-local field. */
export function checkInterviewDate(at: Date, now = new Date()): string | null {
  if (Number.isNaN(at.getTime())) return "Choisis une date et une heure.";
  if (at.getTime() < now.getTime()) return "Choisis une date à venir.";
  if (at.getTime() > now.getTime() + 90 * 86_400_000)
    return "Choisis une date dans les 3 prochains mois.";
  return null;
}

export const MESSAGE_TEMPLATES = [
  "interview",
  "rejection",
  "shortlist",
  "offer",
  "free",
] as const;
export type MessageTemplate = (typeof MESSAGE_TEMPLATES)[number];

export const TEMPLATE_LABELS: Record<MessageTemplate, string> = {
  interview: "Invitation à un entretien",
  rejection: "Refus poli",
  shortlist: "Présélection",
  offer: "Proposition d’embauche",
  free: "Message libre",
};

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] ?? "";

const when = (at: Date) =>
  at.toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Abidjan",
  });

/** Ready-made messages the recruiter can edit before sending. */
export function templateText(
  template: MessageTemplate,
  ctx: {
    candidate: string | null;
    job: string;
    company: string;
    interviewAt?: Date | null;
    interviewPlace?: string | null;
  },
): string {
  const hello = `Bonjour ${firstName(ctx.candidate)}`.trim() + ",";
  switch (template) {
    case "interview":
      return `${hello}\n\nMerci pour ta candidature au poste de ${ctx.job}. Nous aimerions te rencontrer${
        ctx.interviewAt ? ` le ${when(ctx.interviewAt)}` : ""
      }${ctx.interviewPlace ? `, ${ctx.interviewPlace}` : ""}.\n\nMerci de nous confirmer ta présence.\n\n${ctx.company}`;
    case "rejection":
      return `${hello}\n\nMerci pour l’intérêt que tu portes à ${ctx.company} et pour ta candidature au poste de ${ctx.job}. Après étude, nous ne pouvons pas y donner suite cette fois. Nous te souhaitons beaucoup de réussite dans tes recherches.\n\n${ctx.company}`;
    case "shortlist":
      return `${hello}\n\nBonne nouvelle : ta candidature au poste de ${ctx.job} est présélectionnée. Nous revenons vers toi très vite pour la suite.\n\n${ctx.company}`;
    case "offer":
      return `${hello}\n\nNous avons le plaisir de te proposer le poste de ${ctx.job}. Nous te contactons pour en parler ensemble.\n\n${ctx.company}`;
    case "free":
      return `${hello}\n\n\n\n${ctx.company}`;
  }
}
