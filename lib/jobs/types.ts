import { z } from "zod";

/** Contract types shown to users (CLAUDE.md §10). */
export const CONTRACT_TYPES = [
  "CDI",
  "CDD",
  "Stage",
  "Alternance",
  "Intérim",
  "Freelance",
  "Bénévolat",
] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const EXPERIENCE_LEVELS = [
  "debutant",
  "junior",
  "confirme",
  "senior",
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

/** One offer, cleaned, in the shape of the `jobs` table (before enrichment). */
export const normalizedJobSchema = z.object({
  externalId: z.string().min(1).max(200),
  title: z.string().min(2).max(200),
  company: z.string().max(200).nullable(),
  city: z.string().max(120).nullable(),
  country: z.string().length(2),
  contractType: z.enum(CONTRACT_TYPES).nullable(),
  salaryMin: z.number().int().nonnegative().nullable(),
  salaryMax: z.number().int().nonnegative().nullable(),
  currency: z.string().length(3),
  description: z.string().max(20_000).nullable(),
  skills: z.array(z.string().max(80)).max(40),
  applyUrl: z.url().max(2000).nullable(),
  publishedAt: z.date(),
  expiresAt: z.date(),
});
export type NormalizedJob = z.infer<typeof normalizedJobSchema>;

export type FetchParams = {
  country: string;
  since: Date;
  /** End of the window, for sources that query a date range. */
  until?: Date;
  page?: number;
};

/**
 * A source of offers (CLAUDE.md §10). `fetchJobs` returns the provider's raw records;
 * `normalize` turns one into a NormalizedJob, or null when it is unusable.
 */
export interface JobSourceAdapter<Raw = unknown> {
  name: string;
  kind: "api" | "manual" | "user_shared";
  /** Pages to read per run; the pipeline stops earlier on an empty page. */
  maxPages: number;
  /** Full page size: a shorter page is the last one (saves a request). */
  pageSize?: number;
  /** How far back a run looks; the pipeline's default when absent. */
  lookbackDays?: number;
  /** Runs closer together than this are skipped (metered APIs). */
  minIntervalHours?: number;
  /** Number of offers matching a window, when the provider gives it. */
  total?(params: FetchParams): Promise<number>;
  /** Free requests left, when the provider has said so. */
  remainingRequests?(): number | null;
  fetchJobs(params: FetchParams): Promise<Raw[]>;
  normalize(raw: Raw, now: Date): NormalizedJob | null;
}

/** What enrichment adds to an offer (by the fast model later, by rules for now). */
export type JobEnrichment = {
  category: string;
  experienceLevel: ExperienceLevel | null;
  skills: string[];
  scamSignals: string[];
  trustScore: number;
  isSuspicious: boolean;
};

export interface JobEnricher {
  name: string;
  enrich(job: NormalizedJob): Promise<JobEnrichment>;
}

export interface Embedder {
  name: string;
  dimension: number;
  embed(texts: string[]): Promise<number[][]>;
}
