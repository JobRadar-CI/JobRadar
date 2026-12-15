import { z } from "zod";
import { CONTRACT_TYPES } from "@/lib/jobs/types";

/** M5 · Recruiter offers: shared validation (wizard and server actions). */

export const WORK_MODES = {
  on_site: "Sur place",
  hybrid: "Hybride",
  remote: "Télétravail",
} as const;
export type WorkMode = keyof typeof WORK_MODES;

export const APPLY_MODES = {
  jobradar: "Via JobRadar (recommandé)",
  email: "Par e-mail",
  link: "Sur notre site",
} as const;
export type ApplyMode = keyof typeof APPLY_MODES;

export const JOB_STATUS: Record<
  string,
  { label: string; tone: "neutral" | "warn" | "mint" | "danger" | "dark" }
> = {
  draft: { label: "Brouillon", tone: "neutral" },
  submitted: { label: "En validation", tone: "warn" },
  published: { label: "Publiée", tone: "mint" },
  rejected: { label: "Refusée", tone: "danger" },
  closed: { label: "Clôturée", tone: "dark" },
};

export const MAX_QUESTIONS = 3;
export const MAX_SKILLS = 15;
export const MIN_DESCRIPTION = 50;
export const MAX_DEADLINE_DAYS = 60;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au plus.`)
    .optional()
    .transform((v) => v || null);

const amount = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v.replace(/[\s.]/g, ""));
    if (!Number.isInteger(n) || n < 0 || n > 100_000_000) {
      ctx.addIssue({
        code: "custom",
        message: "Montant en FCFA, sans virgule.",
      });
      return z.NEVER;
    }
    return n;
  });

const list = (max: number, itemMax: number, label: string) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      const items = (v ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length > max) {
        ctx.addIssue({ code: "custom", message: `${max} ${label} au plus.` });
        return z.NEVER;
      }
      if (items.some((s) => s.length > itemMax)) {
        ctx.addIssue({
          code: "custom",
          message: `${itemMax} caractères au plus par ligne.`,
        });
        return z.NEVER;
      }
      return [...new Set(items)];
    });

/** "2027-01-31" → a date between tomorrow and 60 days from `now`. */
export function deadlineSchema(now = new Date()) {
  return z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      const fallback = new Date(now.getTime() + 30 * 86_400_000);
      if (!v) return fallback;
      const d = new Date(`${v}T23:59:00Z`);
      const min = now.getTime() + 86_400_000 / 2;
      const max = now.getTime() + MAX_DEADLINE_DAYS * 86_400_000;
      if (Number.isNaN(d.getTime()) || d.getTime() < min || d.getTime() > max) {
        ctx.addIssue({
          code: "custom",
          message: `Choisis une date entre demain et dans ${MAX_DEADLINE_DAYS} jours.`,
        });
        return z.NEVER;
      }
      return d;
    });
}

export const jobStepSchemas = {
  poste: z.object({
    title: z
      .string()
      .trim()
      .min(3, "Indique l’intitulé du poste.")
      .max(120, "120 caractères au plus."),
    contractType: z.enum(CONTRACT_TYPES, {
      error: "Choisis un type de contrat.",
    }),
    city: z.string().trim().min(2, "Indique la ville.").max(80),
    workMode: z.enum(Object.keys(WORK_MODES) as [WorkMode, ...WorkMode[]], {
      error: "Choisis le lieu de travail.",
    }),
  }),
  details: z
    .object({
      salaryMin: amount,
      salaryMax: amount,
      description: z
        .string()
        .trim()
        .min(
          MIN_DESCRIPTION,
          `Décris le poste en ${MIN_DESCRIPTION} caractères au moins.`,
        )
        .max(5000, "5 000 caractères au plus."),
      missions: optional(3000),
      requirements: optional(3000),
      skills: list(MAX_SKILLS, 60, "compétences"),
    })
    .refine(
      (v) =>
        v.salaryMin == null ||
        v.salaryMax == null ||
        v.salaryMin <= v.salaryMax,
      {
        message: "Le salaire minimum dépasse le maximum.",
        path: ["salaryMax"],
      },
    ),
  candidature: z
    .object({
      applyMode: z.enum(
        Object.keys(APPLY_MODES) as [ApplyMode, ...ApplyMode[]],
        {
          error: "Choisis comment recevoir les candidatures.",
        },
      ),
      applyEmail: z
        .string()
        .trim()
        .optional()
        .transform((v) => v?.toLowerCase() || null),
      applyUrl: z
        .string()
        .trim()
        .optional()
        .transform((v) => v || null),
      questions: list(MAX_QUESTIONS, 200, "questions"),
      deadline: z.string().optional(),
    })
    .superRefine((v, ctx) => {
      if (v.applyMode === "email" && !z.email().safeParse(v.applyEmail).success)
        ctx.addIssue({
          code: "custom",
          path: ["applyEmail"],
          message: "Indique une adresse e-mail valide.",
        });
      if (v.applyMode === "link") {
        let ok = false;
        try {
          ok = !!v.applyUrl && new URL(v.applyUrl).protocol === "https:";
        } catch {
          ok = false;
        }
        if (!ok)
          ctx.addIssue({
            code: "custom",
            path: ["applyUrl"],
            message: "Le lien doit commencer par https://.",
          });
      }
    }),
};
export type JobStep = keyof typeof jobStepSchemas;
export const JOB_STEPS: { key: JobStep | "apercu"; label: string }[] = [
  { key: "poste", label: "Poste" },
  { key: "details", label: "Détails" },
  { key: "candidature", label: "Candidature" },
  { key: "apercu", label: "Aperçu" },
];

/** Everything the wizard sends, checked again on the server. */
export function parseJobForm(input: Record<string, unknown>, now = new Date()) {
  const steps = [
    jobStepSchemas.poste.safeParse(input),
    jobStepSchemas.details.safeParse(input),
    jobStepSchemas.candidature.safeParse(input),
  ] as const;
  const deadline = deadlineSchema(now).safeParse(input.deadline);
  for (const [i, r] of steps.entries())
    if (!r.success)
      return {
        ok: false as const,
        step: JOB_STEPS[i]!.key,
        error: r.error.issues[0]!,
      };
  if (!deadline.success)
    return {
      ok: false as const,
      step: "candidature" as const,
      error: deadline.error.issues[0]!,
    };
  const [poste, details, candidature] = steps;
  if (!poste.success || !details.success || !candidature.success)
    throw new Error("unreachable");
  const c = candidature.data;
  return {
    ok: true as const,
    data: {
      ...poste.data,
      ...details.data,
      applyMode: c.applyMode,
      applyEmail: c.applyMode === "email" ? c.applyEmail : null,
      applyUrl: c.applyMode === "link" ? c.applyUrl : null,
      questions: c.questions,
      deadline: deadline.data,
    },
  };
}
export type JobForm = Extract<
  ReturnType<typeof parseJobForm>,
  { ok: true }
>["data"];

/** The texts the scam check and the matching read. */
export function jobText(v: {
  title: string;
  description: string;
  missions: string | null;
  requirements: string | null;
}) {
  return [
    v.description,
    v.missions && `Missions :\n${v.missions}`,
    v.requirements && `Profil recherché :\n${v.requirements}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const FEES_MESSAGE =
  "Ton offre semble demander de l’argent aux candidats (frais de dossier, de formation, caution…). C’est interdit sur JobRadar pour protéger les candidats : retire cette demande pour pouvoir publier.";

export function jobErrorMessage(message: string | undefined): string {
  switch (message) {
    case "job_fees":
      return FEES_MESSAGE;
    case "job_incomplete":
      return `Complète l’intitulé et une description d’au moins ${MIN_DESCRIPTION} caractères.`;
    case "job_closed":
      return "Cette offre est clôturée : duplique-la pour la republier.";
    case "invalid deadline":
      return `La date limite doit être dans les ${MAX_DEADLINE_DAYS} prochains jours.`;
    default:
      return "Ça n’a pas marché. Réessaie.";
  }
}
