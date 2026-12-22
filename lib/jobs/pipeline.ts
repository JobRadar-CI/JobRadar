import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { dedupeBatch, type Keyed } from "./dedupe";
import { toPgVector } from "./embed";
import {
  normalizedJobSchema,
  type Embedder,
  type JobEnricher,
  type JobSourceAdapter,
} from "./types";

type Db = SupabaseClient<Database>;

export type PipelineStats = {
  source: string;
  fetched: number;
  invalid: number;
  duplicates: number;
  unchanged: number;
  saved: number;
  suspicious: number;
  durationMs: number;
};

const DAY = 86_400_000;
const HOUR = 3_600_000;
/** Each run looks back 7 days (CLAUDE.md §10); duplicates are skipped. */
export const LOOKBACK_DAYS = 7;
const CHUNK = 100;

const chunks = <T>(items: T[], size = CHUNK) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

/** Text used for the offer's embedding: what the job is about, not the boilerplate. */
export function embeddingText(
  job: Pick<Keyed, "title" | "description" | "city" | "contractType">,
  skills: string[],
) {
  return [
    job.title,
    job.title,
    skills.join(", "),
    job.contractType ?? "",
    job.city ?? "",
    (job.description ?? "").slice(0, 2000),
  ].join("\n");
}

/**
 * Collect → normalise → deduplicate → enrich → embed → save, for one source.
 * Runs with the service-role client (cron only, CLAUDE.md §4). Never throws: the
 * error is recorded on the source row and returned.
 */
export async function runJobsPipeline({
  db,
  source,
  enricher,
  embedder,
  now = new Date(),
}: {
  db: Db;
  source: JobSourceAdapter;
  enricher: JobEnricher;
  embedder: Embedder;
  now?: Date;
}): Promise<
  | { ok: true; stats: PipelineStats }
  | { ok: false; error: string; stats: PipelineStats }
> {
  const started = Date.now();
  const stats: PipelineStats = {
    source: source.name,
    fetched: 0,
    invalid: 0,
    duplicates: 0,
    unchanged: 0,
    saved: 0,
    suspicious: 0,
    durationMs: 0,
  };

  const { data: sourceRow, error: sourceError } = await db
    .from("job_sources")
    .upsert({ name: source.name, kind: source.kind }, { onConflict: "name" })
    .select("id, status, last_run_at")
    .single();
  if (sourceError || !sourceRow) {
    return {
      ok: false,
      error: "source row unavailable",
      stats: { ...stats, durationMs: Date.now() - started },
    };
  }
  // A metered source is not asked again too soon, whatever calls the route.
  const tooSoon =
    source.minIntervalHours !== undefined &&
    sourceRow.last_run_at !== null &&
    now.getTime() - Date.parse(sourceRow.last_run_at) <
      source.minIntervalHours * HOUR;
  if (sourceRow.status === "paused" || tooSoon) {
    return { ok: true, stats: { ...stats, durationMs: Date.now() - started } };
  }

  try {
    // 1. Collect, page by page.
    const lookback = source.lookbackDays ?? LOOKBACK_DAYS;
    const since = new Date(now.getTime() - lookback * DAY);
    const raws: unknown[] = [];
    for (let page = 1; page <= source.maxPages; page++) {
      const batch = await source.fetchJobs({ country: "CI", since, page });
      raws.push(...batch);
      if (batch.length < (source.pageSize ?? 1)) break;
    }
    stats.fetched = raws.length;

    // 2. Normalise and validate.
    const valid = raws.flatMap((raw) => {
      const job = source.normalize(raw, now);
      const parsed = job ? normalizedJobSchema.safeParse(job) : null;
      if (!parsed?.success) {
        stats.invalid++;
        return [];
      }
      return [parsed.data];
    });

    // 3. Deduplicate inside the batch, then against the catalogue.
    const { kept, duplicates } = dedupeBatch(valid);
    stats.duplicates = duplicates;
    // external id → fingerprint + title already saved for this source. A cleaner title
    // (normalisation improved) is saved again even when the fingerprint is the same.
    const known = new Map<string, string>();
    const keyOf = (fp: string | null, title: string) =>
      `${fp ?? ""}\u0000${title}`;
    const printsElsewhere = new Set<string>(); // fingerprints of other live offers
    for (const ids of chunks(kept.map((j) => j.externalId))) {
      const { data } = await db
        .from("jobs")
        .select("external_id, fingerprint, title")
        .eq("source_id", sourceRow.id)
        .in("external_id", ids);
      for (const row of data ?? [])
        known.set(row.external_id, keyOf(row.fingerprint, row.title));
    }
    for (const prints of chunks([...new Set(kept.map((j) => j.fingerprint))])) {
      const { data } = await db
        .from("jobs")
        .select("source_id, external_id, fingerprint")
        .in("fingerprint", prints)
        .gt("expires_at", now.toISOString());
      for (const row of data ?? []) {
        if (
          row.source_id !== sourceRow.id ||
          !kept.some((j) => j.externalId === row.external_id)
        ) {
          if (row.fingerprint) printsElsewhere.add(row.fingerprint);
        }
      }
    }
    const fresh = kept.filter((job) => {
      if (known.get(job.externalId) === keyOf(job.fingerprint, job.title)) {
        stats.unchanged++;
        return false;
      }
      if (!known.has(job.externalId) && printsElsewhere.has(job.fingerprint)) {
        stats.duplicates++;
        return false;
      }
      return true;
    });

    // 4. Enrich and embed, then 5. save.
    for (const batch of chunks(fresh, 50)) {
      const enriched = await Promise.all(
        batch.map((job) => enricher.enrich(job)),
      );
      const vectors = await embedder.embed(
        batch.map((job, i) => embeddingText(job, enriched[i]!.skills)),
      );
      const rows = batch.map((job, i) => {
        const e = enriched[i]!;
        if (e.isSuspicious) stats.suspicious++;
        return {
          source_id: sourceRow.id,
          external_id: job.externalId,
          title: job.title,
          company: job.company,
          city: job.city,
          country: job.country,
          contract_type: job.contractType,
          salary_min: job.salaryMin,
          salary_max: job.salaryMax,
          currency: job.currency,
          description: job.description,
          skills: e.skills,
          apply_url: job.applyUrl,
          published_at: job.publishedAt.toISOString(),
          expires_at: job.expiresAt.toISOString(),
          trust_score: e.trustScore,
          is_suspicious: e.isSuspicious,
          category: e.category,
          experience_level: e.experienceLevel,
          scam_signals: e.scamSignals,
          fingerprint: job.fingerprint,
          enriched_at: now.toISOString(),
          embedding: toPgVector(vectors[i]!),
        };
      });
      const { error } = await db
        .from("jobs")
        .upsert(rows, { onConflict: "source_id,external_id" });
      if (error) throw new Error(`save failed: ${error.code ?? "unknown"}`);
      stats.saved += rows.length;
    }

    stats.durationMs = Date.now() - started;
    await db
      .from("job_sources")
      .update({
        status: "active",
        last_run_at: now.toISOString(),
        last_error: null,
        last_stats: stats,
      })
      .eq("id", sourceRow.id);
    return { ok: true, stats };
  } catch (cause) {
    const error = (
      cause instanceof Error ? cause.message : "unknown error"
    ).slice(0, 500);
    stats.durationMs = Date.now() - started;
    await db
      .from("job_sources")
      .update({
        status: "error",
        last_run_at: now.toISOString(),
        last_error: error,
        last_stats: stats,
      })
      .eq("id", sourceRow.id);
    return { ok: false, error, stats };
  }
}
