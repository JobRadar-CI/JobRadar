import { dedupeBatch } from "./dedupe";
import type { JobSourceAdapter, NormalizedJob } from "./types";

const DAY = 86_400_000;

export type ProbeReport = {
  source: string;
  days: number;
  fetched: number;
  usable: number;
  unique: number;
  perDay: Record<string, number>;
  perCity: Record<string, number>;
};

/** Counts the Ivorian offers a source returns, per day and per city (`pnpm jobs:probe`). */
export async function probeSource(
  source: JobSourceAdapter,
  days = 7,
  now = new Date(),
): Promise<ProbeReport> {
  const since = new Date(now.getTime() - days * DAY);
  const raws: unknown[] = [];
  for (let page = 1; page <= Math.max(1, source.maxPages); page++) {
    const batch = await source.fetchJobs({
      country: "CI",
      since,
      until: now,
      page,
    });
    raws.push(...batch);
    if (batch.length < (source.pageSize ?? 1)) break;
  }
  const usable = raws
    .map((raw) => source.normalize(raw, now))
    .filter((job): job is NormalizedJob => job !== null);
  const { kept } = dedupeBatch(usable);
  const perDay: Record<string, number> = {};
  const perCity: Record<string, number> = {};
  for (const job of kept) {
    const day = job.publishedAt.toISOString().slice(0, 10);
    perDay[day] = (perDay[day] ?? 0) + 1;
    const city = job.city?.split("·")[0]!.trim() || "Non précisée";
    perCity[city] = (perCity[city] ?? 0) + 1;
  }
  return {
    source: source.name,
    days,
    fetched: raws.length,
    usable: usable.length,
    unique: kept.length,
    perDay: Object.fromEntries(
      Object.entries(perDay).sort(([a], [b]) => a.localeCompare(b)),
    ),
    perCity: Object.fromEntries(
      Object.entries(perCity).sort(([, a], [, b]) => b - a),
    ),
  };
}

export function formatProbe(report: ProbeReport): string {
  const lines = [
    `Source : ${report.source} · ${report.days} derniers jours`,
    `Offres reçues : ${report.fetched} · exploitables : ${report.usable} · uniques : ${report.unique}`,
    `Moyenne : ${(report.unique / report.days).toFixed(1)} offres par jour`,
    "",
    "Par jour :",
    ...Object.entries(report.perDay).map(([day, n]) => `  ${day}  ${n}`),
    "",
    "Par ville :",
    ...Object.entries(report.perCity).map(
      ([city, n]) => `  ${city.padEnd(20)} ${n}`,
    ),
  ];
  return lines.join("\n");
}
