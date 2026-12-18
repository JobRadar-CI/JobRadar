import { z } from "zod";
import { JOB_SECTORS } from "@/lib/jobs/sectors";
import { CONTRACT_TYPES, EXPERIENCE_LEVELS } from "@/lib/jobs/types";

/**
 * Offer filters (M6): one definition for the /offres URL, the filter sheet, saved
 * searches and alerts. Everything lives in the URL, so a filter survives "back" and
 * can be shared or saved as is.
 */

export const RECENT_WINDOWS = { "24h": 1, "7j": 7, "30j": 30 } as const;
export type RecentWindow = keyof typeof RECENT_WINDOWS;

export const WORK_MODE_LABELS = {
  on_site: "Sur place",
  hybrid: "Hybride",
  remote: "Télétravail",
} as const;

export const LEVEL_LABELS: Record<(typeof EXPERIENCE_LEVELS)[number], string> =
  {
    debutant: "Débutant",
    junior: "Junior (1 à 3 ans)",
    confirme: "Confirmé (3 à 7 ans)",
    senior: "Senior (7 ans et plus)",
  };

export const SORTS = {
  pertinence: "Pertinence",
  recent: "Les plus récentes",
  salaire: "Salaire le plus haut",
} as const;
export type Sort = keyof typeof SORTS;

/** Highest monthly salary a filter accepts (FCFA). */
const SALARY_CAP = 10_000_000;

export const offerFiltersSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    ville: z.string().trim().max(60).optional(),
    contrat: z.enum(CONTRACT_TYPES).optional(),
    recent: z.enum(["24h", "7j", "30j"]).optional(),
    salaire: z.coerce.number().int().positive().max(SALARY_CAP).optional(),
    mode: z.enum(["on_site", "hybrid", "remote"]).optional(),
    niveau: z.enum(EXPERIENCE_LEVELS).optional(),
    secteur: z.enum(JOB_SECTORS).optional(),
    suspectes: z.literal("masquer").optional(),
  })
  .strip();
export type OfferFilterValues = z.infer<typeof offerFiltersSchema>;

/** Keys a saved search keeps (the sort and "favoris" are views, not searches). */
export const FILTER_KEYS = [
  "q",
  "ville",
  "contrat",
  "recent",
  "salaire",
  "mode",
  "niveau",
  "secteur",
  "suspectes",
] as const satisfies ReadonlyArray<keyof OfferFilterValues>;

/** Filters shown in the sheet (not the search box nor the quick chips). */
export const SHEET_KEYS = [
  "salaire",
  "mode",
  "niveau",
  "secteur",
  "suspectes",
] as const;

/**
 * The filters of a URL, a form or a saved search, cleaned: each key is checked on its
 * own, so one bad value (an old link, a typo) drops only that key.
 */
export function parseOfferFilters(
  raw: Record<string, unknown>,
): OfferFilterValues {
  const out: Record<string, unknown> = {};
  const shape = offerFiltersSchema.shape;
  for (const key of FILTER_KEYS) {
    const v = raw[key];
    if (v === undefined || v === null || v === "") continue;
    const value = typeof v === "string" ? v.trim() : v;
    if (value === "") continue;
    const parsed = shape[key].safeParse(value);
    if (parsed.success && parsed.data !== undefined) out[key] = parsed.data;
  }
  return out as OfferFilterValues;
}

export const parseSort = (v: unknown): Sort =>
  v === "recent" || v === "salaire" ? v : "pertinence";

/** How many sheet filters are on (the "Filtres (2)" button). */
export const sheetCount = (f: OfferFilterValues) =>
  SHEET_KEYS.filter((k) => f[k] !== undefined).length;

/** Start of the "published since" window, or null. */
export function recentSince(
  recent: RecentWindow | undefined,
  now: Date,
): string | null {
  if (!recent) return null;
  return new Date(
    now.getTime() - RECENT_WINDOWS[recent] * 86_400_000,
  ).toISOString();
}

/** City text safe for ilike ("Abidjan" also matches "Abidjan · Cocody"). */
export const cityPattern = (ville: string) =>
  `%${ville.replace(/[%_,()\\]/g, "").slice(0, 60)}%`;

/** Minimal shape of a Supabase query on `jobs` that filters can be applied to. */
export interface JobsQuery<Self> {
  eq(column: string, value: string | boolean): Self;
  gte(column: string, value: string): Self;
  ilike(column: string, pattern: string): Self;
  or(filters: string): Self;
  textSearch(
    column: string,
    query: string,
    options?: { config?: string; type?: "plain" | "phrase" | "websearch" },
  ): Self;
}

/** Applies every filter to a `jobs` query (offers list, alerts). */
export function applyOfferFilters<Q extends JobsQuery<Q>>(
  query: Q,
  f: OfferFilterValues,
  now: Date = new Date(),
): Q {
  let q = query;
  if (f.q)
    q = q.textSearch("search", f.q, { config: "french", type: "websearch" });
  if (f.contrat) q = q.eq("contract_type", f.contrat);
  if (f.ville) q = q.ilike("city", cityPattern(f.ville));
  const since = recentSince(f.recent, now);
  if (since) q = q.gte("published_at", since);
  if (f.salaire)
    q = q.or(`salary_min.gte.${f.salaire},salary_max.gte.${f.salaire}`);
  if (f.mode) q = q.eq("work_mode", f.mode);
  if (f.niveau) q = q.eq("experience_level", f.niveau);
  if (f.secteur) q = q.eq("category", f.secteur);
  if (f.suspectes) q = q.eq("is_suspicious", false);
  return q;
}
