import { z } from "zod";
import { cvProfileSchema } from "@/lib/cv/schema";

/**
 * What the phone keeps for offline use (CLAUDE.md §14): the saved offers and the last
 * CV. Stored in IndexedDB only, never in localStorage, and wiped at sign-out.
 */
export const offlineJobSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  company: z.string().nullable(),
  city: z.string().nullable(),
  contractType: z.string().nullable(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  description: z.string().nullable(),
  applyUrl: z.string().nullable(),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});
export type OfflineJob = z.infer<typeof offlineJobSchema>;

export const offlineSnapshotSchema = z.object({
  version: z.literal(1),
  savedAt: z.string(),
  firstName: z.string().nullable(),
  jobs: z.array(offlineJobSchema).max(100),
  cv: cvProfileSchema.nullable(),
});
export type OfflineSnapshot = z.infer<typeof offlineSnapshotSchema>;

/** Only http(s) links can be opened from the offline page. */
export function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

/** "Mis à jour il y a 3 h" for the offline page. */
export function freshnessLabel(savedAt: string, now = new Date()): string {
  const minutes = Math.max(
    0,
    Math.round((now.getTime() - Date.parse(savedAt)) / 60_000),
  );
  if (minutes < 2) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "hier" : `il y a ${days} jours`;
}
