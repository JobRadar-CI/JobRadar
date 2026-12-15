import { IVORIAN_CITIES, normalize as fold } from "@/lib/cv/parse-text";
import type { ContractType } from "./types";

/** Offers stay visible at most 45 days after publication (CLAUDE.md §10). */
export const MAX_AGE_DAYS = 45;
const DAY = 86_400_000;

export const ABIDJAN_COMMUNES = [
  "Cocody",
  "Plateau",
  "Yopougon",
  "Marcory",
  "Treichville",
  "Adjamé",
  "Abobo",
  "Koumassi",
  "Port-Bouët",
  "Attécoubé",
  "Songon",
  "Riviera",
  "Angré",
  "Zone 4",
  "Vridi",
  "Deux-Plateaux",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (name: string) =>
  new RegExp(
    `(^|[^a-z0-9])${escape(fold(name)).replace(/-/g, "[- ]")}($|[^a-z0-9])`,
  );

/** Collapses spaces, strips control characters and HTML tags left by some sources. */
export function cleanText(value: unknown, max = 20_000): string | null {
  if (typeof value !== "string") return null;
  const text = value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|div)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "’")
    .replace(/&quot;/g, '"')

    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text ? text.slice(0, max) : null;
}

/** "Responsable  ENTREPÔT (H/F) - URGENT" → "Responsable entrepôt". */
export function cleanTitle(value: unknown): string | null {
  const text = cleanText(value, 300);
  if (!text) return null;
  let title = text
    .split("\n")[0]!
    .replace(/\((h|f)\s*\/\s*(f|h)\)|\b(h|f)\s*\/\s*(f|h)\b/gi, "")
    // "URGENT" anywhere; "Recrutement", "Avis de recrutement"… only as a leading label,
    // so "Chargé de recrutement" keeps its last word.
    .replace(/[-–—:|]*\s*\burgent\b\s*!*/gi, " ")
    .replace(
      /^\s*(avis de recrutement|recrutement|offre d['’]emploi|on recrute)\s*(de|d['’]|:|-|–)?\s*/i,
      "",
    )
    .replace(/^\s*[-–—:|]+|[-–—:|]+\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Titles written in capitals are hard to read on a phone.
  if (title.length > 4 && title === title.toUpperCase()) {
    title = title.charAt(0) + title.slice(1).toLowerCase();
  }
  title = title.charAt(0).toUpperCase() + title.slice(1);
  return title.length >= 2 ? title.slice(0, 200) : null;
}

/** Finds the Ivorian city (and Abidjan commune) in a free-text location. */
export function normalizeCity(value: unknown): string | null {
  const text = cleanText(value, 300);
  if (!text) return null;
  const n = fold(text);
  if (/\b(teletravail|remote|a distance)\b/.test(n)) return "Télétravail";
  const commune = ABIDJAN_COMMUNES.find((c) => wordRe(c).test(n));
  if (commune) return `Abidjan · ${commune}`;
  const city = IVORIAN_CITIES.find((c) => wordRe(c).test(n));
  if (city) return city;
  return (
    text
      .split(/[,;\n]/)[0]!
      .trim()
      .slice(0, 120) || null
  );
}

export function normalizeContract(value: unknown): ContractType | null {
  const n = typeof value === "string" ? fold(value) : "";
  if (!n) return null;
  if (/\bcdi\b|indetermin|permanent|full[- ]?time/.test(n)) return "CDI";
  if (/\bcdd\b|determin|temporaire|contrat a duree|contract\b/.test(n))
    return "CDD";
  if (/alternan|apprenti/.test(n)) return "Alternance";
  if (/\bstage|stagiaire|intern/.test(n)) return "Stage";
  if (/interim/.test(n)) return "Intérim";
  if (/freelance|independant|consultant|prestat|mission/.test(n))
    return "Freelance";
  if (/benevol|volontari/.test(n)) return "Bénévolat";
  return null;
}

/**
 * Monthly salary in FCFA from text such as "300 000 FCFA", "250k - 400k F CFA",
 * "entre 150.000 et 200.000 FCFA". Amounts outside 20 000 – 20 000 000 are ignored.
 */
export function parseSalaryFcfa(value: unknown): {
  min: number | null;
  max: number | null;
} {
  const none = { min: null, max: null };
  if (typeof value === "number")
    return plausible(value) ? { min: value, max: value } : none;
  if (typeof value !== "string") return none;
  const text = fold(value).replace(/(\d)[\s.](?=\d{3}\b)/g, "$1");
  const amounts = [...text.matchAll(/(\d+(?:,\d+)?)\s*(k|m|millions?)?\b/g)]
    .map(([, num, unit]) => {
      const n = Number(num!.replace(",", "."));
      if (unit === "k") return n * 1_000;
      if (unit && unit.startsWith("m")) return n * 1_000_000;
      return n;
    })
    .filter(plausible)
    .map(Math.round);
  if (!amounts.length) return none;
  return { min: Math.min(...amounts), max: Math.max(...amounts) };
}

const plausible = (n: number) =>
  Number.isFinite(n) && n >= 20_000 && n <= 20_000_000;

export function parseDate(value: unknown): Date | null {
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Publication date, never in the future, and the expiry capped at 45 days. */
export function offerDates(
  published: unknown,
  expires: unknown,
  now: Date,
): { publishedAt: Date; expiresAt: Date } {
  const p = parseDate(published);
  const publishedAt = p && p.getTime() <= now.getTime() ? p : now;
  const cap = new Date(publishedAt.getTime() + MAX_AGE_DAYS * DAY);
  const e = parseDate(expires);
  const expiresAt = e && e.getTime() < cap.getTime() ? e : cap;
  return { publishedAt, expiresAt };
}

export function cleanUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

/**
 * Same offer posted on several sites: same title, company and city once folded.
 * Used after the (source, external id) check to drop cross-source duplicates.
 */
export function fingerprint(job: {
  title: string;
  company: string | null;
  city: string | null;
}) {
  const part = (s: string | null) =>
    fold(s ?? "")
      .replace(/\b(sarl|sa|sas|ci|cote d'ivoire|groupe|ste|societe)\b/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const city = part(job.city?.split("·")[0] ?? null);
  return [part(job.title), part(job.company), city].join("|");
}
