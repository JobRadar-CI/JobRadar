import { fingerprint } from "./normalize";
import type { NormalizedJob } from "./types";

export type Keyed = NormalizedJob & { fingerprint: string };

/**
 * Drops duplicates inside one batch: first by external id, then by fingerprint
 * (same title + company + city, e.g. an offer reposted under a new id). The most
 * recently published copy is kept.
 */
export function dedupeBatch(jobs: NormalizedJob[]): {
  kept: Keyed[];
  duplicates: number;
} {
  const byId = new Map<string, Keyed>();
  for (const job of jobs) {
    const keyed = { ...job, fingerprint: fingerprint(job) };
    const previous = byId.get(job.externalId);
    if (!previous || previous.publishedAt < job.publishedAt)
      byId.set(job.externalId, keyed);
  }
  const byPrint = new Map<string, Keyed>();
  for (const job of byId.values()) {
    const previous = byPrint.get(job.fingerprint);
    if (!previous || previous.publishedAt < job.publishedAt)
      byPrint.set(job.fingerprint, job);
  }
  const kept = [...byPrint.values()];
  return { kept, duplicates: jobs.length - kept.length };
}
