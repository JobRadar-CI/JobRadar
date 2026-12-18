import { z } from "zod";
import {
  FILTER_KEYS,
  LEVEL_LABELS,
  WORK_MODE_LABELS,
  offerFiltersSchema,
  parseOfferFilters,
  type OfferFilterValues,
} from "./offer-filters";

/**
 * Saved search filters (chantier 3, M6). A saved search keeps the same filters as the
 * /offres URL (lib/matching/offer-filters.ts), checked the same way.
 */

export const savedFiltersSchema = offerFiltersSchema;
export type SavedFilterValues = OfferFilterValues;
export { FILTER_KEYS };

/** The filters of a URL or a form, cleaned; empty or invalid values dropped. */
export const pickFilters = (raw: Record<string, unknown>): SavedFilterValues =>
  parseOfferFilters(raw);

export const hasFilters = (f: SavedFilterValues) =>
  FILTER_KEYS.some((k) => f[k] !== undefined && f[k] !== "");

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const RECENT_LABELS = {
  "24h": "moins de 24 h",
  "7j": "moins de 7 jours",
  "30j": "moins de 30 jours",
} as const;

const money = (n: number) =>
  `${new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f|\u00a0/g, " ")} FCFA`;

/** "Comptable, Abidjan, CDI, moins de 7 jours": the suggested name. */
export function filterLabel(f: SavedFilterValues): string {
  const parts = [
    f.q ? capital(f.q) : null,
    f.ville ? capital(f.ville) : null,
    f.contrat ?? null,
    f.recent ? RECENT_LABELS[f.recent] : null,
    f.secteur ?? null,
    f.mode ? WORK_MODE_LABELS[f.mode].toLowerCase() : null,
    f.niveau ? LEVEL_LABELS[f.niveau].split(" (")[0]!.toLowerCase() : null,
    f.salaire ? `dès ${money(f.salaire)}` : null,
  ].filter(Boolean);
  return (parts.join(", ") || "Toutes les offres").slice(0, 40);
}

/** /offres with these filters (same key order as FILTER_KEYS). */
export function filtersHref(f: SavedFilterValues): string {
  const q = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const v = f[key];
    if (v !== undefined && v !== "") q.set(key, String(v));
  }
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

/** How often a saved search sends an alert (M6). The cron runs every hour, 7 h to 20 h. */
export const ALERT_FREQUENCIES = {
  daily: "Une fois par jour",
  immediate: "Dès qu’une offre arrive (chaque heure)",
  weekly: "Une fois par semaine",
  off: "Jamais, juste enregistrer",
} as const;
export type AlertFrequency = keyof typeof ALERT_FREQUENCIES;
export const alertFrequencySchema = z.enum([
  "off",
  "immediate",
  "daily",
  "weekly",
]);
