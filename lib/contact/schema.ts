import { z } from "zod";
import { CONTACT_TOPICS } from "@/lib/help/content";

const topics = CONTACT_TOPICS.map((t) => t.value) as [string, ...string[]];

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Indique ton nom." })
    .max(120, { error: "Ton nom est trop long." }),
  contact: z
    .string()
    .trim()
    .min(5, { error: "Indique ton e-mail ou ton numéro." })
    .max(200, { error: "Trop long." })
    .refine(
      (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^\+?[\d\s.-]{8,20}$/.test(v),
      { error: "Indique une adresse e-mail ou un numéro de téléphone valide." },
    ),
  topic: z.enum(topics, { error: "Choisis un sujet." }),
  message: z
    .string()
    .trim()
    .min(10, { error: "Ton message est trop court (10 caractères minimum)." })
    .max(4000, {
      error: "Ton message est trop long (4 000 caractères maximum).",
    }),
});

export type ContactInput = z.infer<typeof contactSchema>;
