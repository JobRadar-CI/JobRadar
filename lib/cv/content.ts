import { cvProfileSchema, type CvProfile } from "./schema";
import type { CvSection } from "./templates/sections";

/**
 * Pure helpers of the CV builder's content editor (M3 part 2): what can be listed,
 * moved, removed and undone. No I/O here, so it is unit-tested.
 */

/** Sections whose items form a list that can be reordered. */
export const LIST_KEYS = {
  experience: "experiences",
  formation: "education",
  competences: "skills",
  langues: "languages",
  certifications: "certifications",
  projets: "projects",
  benevolat: "volunteering",
  permis: "licenses",
  interets: "interests",
} as const satisfies Partial<Record<CvSection, keyof CvProfile>>;
export type ListSection = keyof typeof LIST_KEYS;
export type ListKey = (typeof LIST_KEYS)[ListSection];

export const isListSection = (s: CvSection): s is ListSection => s in LIST_KEYS;

/** Sections made of short words (chips), edited in one sheet. */
export const TAG_SECTIONS = [
  "competences",
  "langues",
  "certifications",
  "permis",
  "interets",
] as const satisfies readonly ListSection[];
export type TagSection = (typeof TAG_SECTIONS)[number];
export const isTagSection = (s: CvSection): s is TagSection =>
  (TAG_SECTIONS as readonly string[]).includes(s);

/** Maximum number of items per list (same limits as the CV schema). */
export const LIST_MAX: Record<ListKey, number> = {
  experiences: 30,
  education: 15,
  skills: 60,
  languages: 15,
  certifications: 20,
  projects: 15,
  volunteering: 10,
  licenses: 10,
  interests: 15,
};

export function listOf<K extends ListKey>(profile: CvProfile, key: K) {
  return (profile[key] ?? []) as NonNullable<CvProfile[K]>;
}

export function setList<K extends ListKey>(
  profile: CvProfile,
  key: K,
  items: NonNullable<CvProfile[K]>,
): CvProfile {
  return { ...profile, [key]: items };
}

/** Moves one element of an array; out-of-range moves return the array unchanged. */
export function move<T>(items: readonly T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  )
    return [...items];
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export const removeAt = <T>(items: readonly T[], index: number): T[] =>
  items.filter((_, i) => i !== index);

export const replaceAt = <T>(
  items: readonly T[],
  index: number,
  item: T,
): T[] => items.map((x, i) => (i === index ? item : x));

/** Trimmed text, or null when empty (the schema uses null for "not given"). */
export function clean(value: string): string | null {
  const v = value.replace(/\s+/g, " ").trim();
  return v ? v : null;
}

/** One bullet per line; leading dashes and dots are dropped, empty lines ignored. */
export function bulletsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^[\s•\-–*]+/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
}

/** Adds chips typed as "Excel, Word; SAP" without duplicates (case-insensitive). */
export function addTags(
  current: readonly string[],
  typed: string,
  max: number,
): string[] {
  const seen = new Set(current.map((t) => t.toLowerCase()));
  const next = [...current];
  for (const raw of typed.split(/[,;\n]/)) {
    const tag = raw.replace(/\s+/g, " ").trim();
    if (!tag || seen.has(tag.toLowerCase()) || next.length >= max) continue;
    seen.add(tag.toLowerCase());
    next.push(tag);
  }
  return next;
}

/** "2021-03" from an <input type="month">, "" → null; other values are rejected. */
export function monthValue(value: string): string | null {
  return /^\d{4}-\d{2}$/.test(value) ? value : null;
}

/** An end date before its start is an input mistake, flagged next to the field. */
export function periodError(
  start: string | null,
  end: string | null,
): string | null {
  if (start && end && end < start)
    return "La date de fin est avant la date de début.";
  return null;
}

/** The profile is kept only if it still fits the schema (lengths, counts). */
export function validProfile(profile: CvProfile): CvProfile | null {
  const parsed = cvProfileSchema.safeParse(profile);
  return parsed.success ? parsed.data : null;
}

// --- Undo ------------------------------------------------------------------------------

export type History<T> = { past: T[]; present: T };
export const HISTORY_LIMIT = 30;

export const startHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
});

/** Records a new state; the oldest steps are forgotten beyond the limit. */
export function push<T>(h: History<T>, next: T): History<T> {
  if (Object.is(next, h.present)) return h;
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next };
}

/**
 * Typing in one field changes the state on every key press; those changes are merged
 * into one undo step (the step before the field was first touched is kept).
 */
export function replace<T>(h: History<T>, next: T): History<T> {
  return { ...h, present: next };
}

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1]! };
}

export const canUndo = (h: History<unknown>) => h.past.length > 0;
