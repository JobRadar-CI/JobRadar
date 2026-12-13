import { z } from "zod";
import {
  cleanText,
  cleanTitle,
  cleanUrl,
  normalizeCity,
  normalizeContract,
  offerDates,
} from "../normalize";
import type { JobSourceAdapter, NormalizedJob } from "../types";

/**
 * Offers typed by an admin in the back-office (Lot 10), or later by a recruiter.
 * They are written straight to the catalogue after moderation, so `fetchJobs` has
 * nothing to collect; `normalize` is shared with the back-office form.
 */
export const manualJobInputSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().trim().min(2).max(200),
  company: z.string().trim().min(2).max(200),
  city: z.string().trim().max(120).optional(),
  contract: z.string().trim().max(60).optional(),
  salaryMin: z.number().int().min(0).max(20_000_000).optional(),
  salaryMax: z.number().int().min(0).max(20_000_000).optional(),
  description: z.string().trim().min(20).max(20_000),
  applyUrl: z.url().optional(),
  expiresAt: z.coerce.date().optional(),
});
export type ManualJobInput = z.infer<typeof manualJobInputSchema>;

export const manualSource: JobSourceAdapter<ManualJobInput> = {
  name: "manual",
  kind: "manual",
  maxPages: 0,
  async fetchJobs() {
    return [];
  },
  normalize(raw, now): NormalizedJob | null {
    const input = manualJobInputSchema.safeParse(raw);
    if (!input.success) return null;
    const job = input.data;
    const title = cleanTitle(job.title);
    if (!title) return null;
    return {
      externalId: job.id,
      title,
      company: cleanText(job.company, 200),
      city: normalizeCity(job.city),
      country: "CI",
      contractType: normalizeContract(job.contract),
      salaryMin: job.salaryMin ?? null,
      salaryMax: job.salaryMax ?? job.salaryMin ?? null,
      currency: "XOF",
      description: cleanText(job.description),
      skills: [],
      applyUrl: cleanUrl(job.applyUrl),
      ...offerDates(now, job.expiresAt, now),
    };
  },
};
