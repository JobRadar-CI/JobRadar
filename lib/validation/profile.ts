import { z } from "zod";
import { normalizeIvorianPhone } from "@/lib/validation/auth";
import {
  AVAILABILITY,
  EDUCATION,
  MAX_TARGET_ROLES,
  MOBILITY,
  PROFILE_CONTRACTS,
} from "@/lib/profile/options";

/** Shared validation of the profile screens (M2). Empty fields mean "not said". */

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, { error: message })
    .transform((v) => v || null);

/** "250 000", "250000 FCFA" → 250000; empty → null. */
const fcfa = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const digits = v.replace(/[\s.  ]|fcfa|f/gi, "");
    if (!digits) return null;
    if (!/^\d{1,9}$/.test(digits)) {
      ctx.addIssue({
        code: "custom",
        message: "Écris le salaire en chiffres, par exemple 250 000.",
      });
      return z.NEVER;
    }
    return Number(digits);
  });

const choice = <T extends Record<string, string>>(options: T) =>
  z
    .string()
    .transform((v) => (v === "" ? null : v))
    .pipe(
      z
        .enum(Object.keys(options) as [keyof T & string, ...string[]])
        .nullable(),
    );

export const searchPrefsSchema = z
  .object({
    targetRoles: z
      .array(
        z
          .string()
          .trim()
          .max(80, { error: "Un intitulé de poste est trop long." }),
      )
      .transform((list) => [
        ...new Map(
          list.filter(Boolean).map((r) => [r.toLocaleLowerCase("fr"), r]),
        ).values(),
      ])
      .pipe(
        z.array(z.string()).max(MAX_TARGET_ROLES, {
          error: `Garde ${MAX_TARGET_ROLES} postes au maximum.`,
        }),
      ),
    contracts: z.array(z.enum(PROFILE_CONTRACTS)),
    city: optionalText(80, "Le nom de la ville est trop long."),
    mobility: choice(MOBILITY),
    remoteOk: z.boolean(),
    salaryMin: fcfa,
    salaryMax: fcfa,
    availability: choice(AVAILABILITY),
    availableFrom: z
      .string()
      .trim()
      .transform((v) => v || null)
      .pipe(z.iso.date({ error: "Choisis une date valide." }).nullable()),
    education: choice(EDUCATION),
    yearsExperience: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(
        z
          .number({ error: "Indique un nombre d’années." })
          .int({ error: "Indique un nombre entier d’années." })
          .min(0, { error: "Le nombre d’années ne peut pas être négatif." })
          .max(60, { error: "Indique au plus 60 ans d’expérience." })
          .nullable(),
      ),
  })
  .superRefine((v, ctx) => {
    if (
      v.salaryMin !== null &&
      v.salaryMax !== null &&
      v.salaryMax < v.salaryMin
    )
      ctx.addIssue({
        code: "custom",
        path: ["salaryMax"],
        message: "Le salaire maximum doit être plus grand que le minimum.",
      });
    if (v.availability === "date" && !v.availableFrom)
      ctx.addIssue({
        code: "custom",
        path: ["availableFrom"],
        message: "Choisis la date à partir de laquelle tu es disponible.",
      });
  });
export type SearchPrefs = z.output<typeof searchPrefsSchema>;

export const personalInfoSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: "Indique ton nom complet." })
    .max(120, { error: "Ton nom est trop long." }),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const e164 = normalizeIvorianPhone(v);
      if (!e164) {
        ctx.addIssue({
          code: "custom",
          message: "Numéro invalide : 10 chiffres, par exemple 07 08 12 34 56.",
        });
        return z.NEVER;
      }
      return e164;
    }),
  city: optionalText(80, "Le nom de la ville est trop long."),
});
export type PersonalInfo = z.output<typeof personalInfoSchema>;

/** Reads the search form (checkbox lists, repeated role fields). */
export function searchPrefsInput(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? "");
  return {
    targetRoles: form.getAll("targetRole").map(String),
    contracts: form.getAll("contract").map(String),
    city: text("city"),
    mobility: text("mobility"),
    remoteOk: form.get("remoteOk") === "on",
    salaryMin: text("salaryMin"),
    salaryMax: text("salaryMax"),
    availability: text("availability"),
    availableFrom: text("availableFrom"),
    education: text("education"),
    yearsExperience: text("yearsExperience"),
  };
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
