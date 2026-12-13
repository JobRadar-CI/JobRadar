import { z } from "zod";

/**
 * Normalises an Ivorian mobile number to E.164 (+225 followed by 10 digits).
 * Accepts "07 08 12 34 56", "0708123456", "+225 07 08 12 34 56", "00225…" or "225…".
 */
export function normalizeIvorianPhone(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 13 && digits.startsWith("225"))
    digits = digits.slice(3);
  return /^0[1579]\d{8}$/.test(digits) ? `+225${digits}` : null;
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNextPath(next: unknown, fallback = "/accueil"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next;
}

const fullName = z
  .string()
  .trim()
  .min(2, { error: "Indique ton nom complet." })
  .max(120, { error: "Ton nom est trop long." });

const consent = z.literal("on", {
  error: "Coche la case pour accepter l’analyse de ton CV par Radar.",
});

export const requestCodeSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("signup"),
    channel: z.enum(["email", "phone"]),
    fullName,
    consent,
    contact: z.string().trim().min(1, { error: "Ce champ est obligatoire." }),
  }),
  z.object({
    mode: z.literal("login"),
    channel: z.enum(["email", "phone"]),
    contact: z.string().trim().min(1, { error: "Ce champ est obligatoire." }),
  }),
]);

export const emailSchema = z.email({
  error: "Cette adresse e-mail n’est pas valide.",
});

export const verifyCodeSchema = z.object({
  phone: z.string().regex(/^\+225\d{10}$/),
  token: z.string().regex(/^\d{6}$/, { error: "Le code contient 6 chiffres." }),
});

export const profileSchema = z.object({
  fullName,
  city: z
    .string()
    .trim()
    .max(80, { error: "Nom de ville trop long." })
    .optional(),
});
