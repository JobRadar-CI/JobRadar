import { z } from "zod";
import { normalizeIvorianPhone } from "@/lib/validation/auth";

/** M4 · Companies and recruiters: shared validation (forms and server actions). */

export const COMPANY_SIZES = [
  { value: "1-10", label: "1 à 10 personnes" },
  { value: "11-50", label: "11 à 50 personnes" },
  { value: "51-200", label: "51 à 200 personnes" },
  { value: "201-500", label: "201 à 500 personnes" },
  { value: "500+", label: "Plus de 500 personnes" },
] as const;

export const COMPANY_SECTORS = [
  "Commerce et distribution",
  "Banque, assurance et microfinance",
  "Bâtiment et travaux publics",
  "Industrie et agroalimentaire",
  "Informatique et télécoms",
  "Logistique et transport",
  "Santé",
  "Hôtellerie et restauration",
  "Éducation et formation",
  "Services aux entreprises",
  "ONG et institutions",
  "Autre",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères au plus.`)
    .transform((v) => v || null)
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** "ebene.ci" → "https://ebene.ci"; empty → null. */
export const websiteSchema = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    try {
      const u = new URL(url);
      if (!u.hostname.includes(".")) throw new Error("host");
      return u.toString().replace(/\/$/, "");
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Cette adresse de site n’est pas valide.",
      });
      return z.NEVER;
    }
  });

export const phoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const phone = normalizeIvorianPhone(v);
    if (!phone) {
      ctx.addIssue({
        code: "custom",
        message:
          "Numéro ivoirien attendu : 10 chiffres, par exemple 07 08 12 34 56.",
      });
      return z.NEVER;
    }
    return phone;
  });

export const companyRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, "Indique ton nom.").max(120),
  phone: phoneSchema,
  jobTitle: optionalText(80),
  name: z
    .string()
    .trim()
    .min(2, "Indique le nom de l’entreprise.")
    .max(120, "120 caractères au plus."),
  sector: z.enum(COMPANY_SECTORS, { error: "Choisis un secteur." }),
  size: z.enum(COMPANY_SIZES.map((s) => s.value) as [string, ...string[]], {
    error: "Choisis une taille.",
  }),
  city: z.string().trim().min(2, "Indique la ville.").max(80),
  website: websiteSchema,
  rccm: optionalText(40),
});
export type CompanyRegistration = z.infer<typeof companyRegistrationSchema>;

export const companyEditSchema = companyRegistrationSchema
  .pick({
    name: true,
    sector: true,
    size: true,
    city: true,
    website: true,
    rccm: true,
  })
  .extend({
    description: optionalText(2000),
    benefits: optionalText(1000),
  });

export const recruiterAccountSchema = companyRegistrationSchema.pick({
  fullName: true,
  phone: true,
});

export const inviteSchema = z.object({
  email: z.email("Cette adresse e-mail n’est pas valide.").max(200),
});

export const LOGO_MAX_BYTES = 1_048_576;

/** The image type read from the file's first bytes (never from its name). */
export function sniffImage(bytes: Uint8Array): "png" | "jpg" | "webp" | null {
  if (bytes.length < 12) return null;
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  const ascii = (a: number, b: number) =>
    String.fromCharCode(...bytes.slice(a, b));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

export const COMPANY_STATUS: Record<string, { label: string; text: string }> = {
  pending: {
    label: "En vérification",
    text: "Notre équipe vérifie ton entreprise, en général sous 2 jours ouvrés. Tu peux déjà compléter sa présentation.",
  },
  verified: {
    label: "Entreprise vérifiée",
    text: "Ton entreprise est vérifiée : elle porte le badge « Entreprise vérifiée » et tu pourras publier tes offres.",
  },
  rejected: {
    label: "Vérification refusée",
    text: "Nous n’avons pas pu vérifier ton entreprise. Corrige les informations ci-dessous ou écris-nous.",
  },
};

/** Messages for the database errors raised by register_company() / invitations. */
export function registrationError(message: string | undefined): string {
  switch (message) {
    case "candidate_account":
      return "Ce compte est déjà un compte candidat (CV ou candidatures). Pour recruter, crée un compte avec une autre adresse e-mail.";
    case "already_member":
      return "Ce compte fait déjà partie d’une entreprise.";
    case "invalid_invitation":
      return "Cette invitation n’est plus valable, ou elle a été envoyée à une autre adresse e-mail.";
    default:
      return "Ça n’a pas marché. Réessaie.";
  }
}
