import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { getEmbedder } from "@/lib/jobs/embed";
import { getJobEnricher } from "@/lib/jobs/enrich";
import { runJobsPipeline } from "@/lib/jobs/pipeline";
import { configuredSources } from "@/lib/jobs/sources";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Jobs pipeline, called every 6 hours by Supabase Cron (CRON_SECRET bearer).
 * Returns counts only: no offer content, no personal data.
 */
async function handle(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  if (!db)
    return NextResponse.json({ error: "not configured" }, { status: 503 });

  const { sources, unknown } = configuredSources();
  const enricher = getJobEnricher();
  const embedder = getEmbedder();
  const results = [];
  for (const source of sources) {
    const result = await runJobsPipeline({ db, source, enricher, embedder });
    console.info(
      `[cron/jobs] source=${source.name} ok=${result.ok} ${JSON.stringify(result.stats)}`,
    );
    results.push(result);
  }
  const ok = results.every((r) => r.ok);
  return NextResponse.json(
    { ok, ignoredSources: unknown, results },
    { status: ok ? 200 : 500 },
  );
}

export const GET = handle;
export const POST = handle;
