import { z } from "zod";

export const APPLICATION_STATUSES = [
  "prepared",
  "sent",
  "followed_up",
  "interview",
  "offer",
  "rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

export const LETTER_VARIANTS = ["standard", "court", "formel"] as const;
export type LetterVariant = (typeof LETTER_VARIANTS)[number];
export const letterVariantSchema = z.enum(LETTER_VARIANTS);

/** Everything Radar wrote for one application. Stored in `applications.drafts`. */
export const applicationDraftsSchema = z.object({
  letters: z.object({
    standard: z.string().max(4000),
    court: z.string().max(4000),
    formel: z.string().max(4000),
  }),
  whatsapp: z.string().max(1500),
  email: z.object({
    subject: z.string().max(200),
    body: z.string().max(4000),
  }),
  followUp: z.string().max(1500),
  tips: z.array(z.string().max(300)).max(5),
  /** What the tailored CV puts forward, e.g. "SAP et Excel mis en avant". */
  highlights: z.array(z.string().max(200)).max(4),
});
export type ApplicationDrafts = z.infer<typeof applicationDraftsSchema>;

/** The offer facts the writer needs. */
export type DraftJob = {
  title: string;
  company: string | null;
  city: string | null;
  skills: string[];
};
