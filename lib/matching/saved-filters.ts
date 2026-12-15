import { z } from "zod";
import { CONTRACT_TYPES } from "@/lib/jobs/types";

/**
 * Saved search filters (chantier 3). Only the search filters are kept: text, city,
 * contract and "less than 7 days". Values are checked like the /offres parameters.
 */

export const savedFiltersSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    ville: z.string().trim().max(60).optional(),
    contrat: z.enum(CONTRACT_TYPES).optional(),
    recent: z.literal("7j").optional(),
  })
  .strip();
export type SavedFilterValues = z.infer<typeof savedFiltersSchema>;

export const FILTER_KEYS = ["q", "ville", "contrat", "recent"] as const;

/** The filters of a URL or a form, cleaned; empty values dropped. */
export function pickFilters(raw: Record<string, unknown>): SavedFilterValues {
  const input: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const v = raw[key];
    if (typeof v === "string" && v.trim()) input[key] = v.trim();
  }
  const parsed = savedFiltersSchema.safeParse(input);
  return parsed.success ? parsed.data : {};
}

export const hasFilters = (f: SavedFilterValues) =>
  FILTER_KEYS.some((k) => Boolean(f[k]));

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Comptable, Abidjan, CDI, moins de 7 jours": the suggested name. */
export function filterLabel(f: SavedFilterValues): string {
  const parts = [
    f.q ? capital(f.q) : null,
    f.ville ? capital(f.ville) : null,
    f.contrat ?? null,
    f.recent ? "moins de 7 jours" : null,
  ].filter(Boolean);
  return (parts.join(", ") || "Toutes les offres").slice(0, 40);
}

/** /offres with these filters. */
export function filtersHref(f: SavedFilterValues): string {
  const q = new URLSearchParams();
  for (const key of FILTER_KEYS) if (f[key]) q.set(key, f[key]!);
  const s = q.toString();
  return s ? `/offres?${s}` : "/offres";
}

export const filterNameSchema = z
  .string()
  .trim()
  .min(1, "Donne un nom à ce filtre.")
  .max(40, "40 caractères au plus.");

export const SAVED_FILTERS_LIMIT_MESSAGE = (max: string | null) =>
  `Tu as déjà ${max ?? "le maximum de"} filtres enregistrés. Supprime-en un, ou prends un pass pour en garder plus.`;
