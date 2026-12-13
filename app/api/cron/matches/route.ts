import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { refreshMatches } from "@/lib/matching/refresh";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Stops before the function limit; the users left are handled by the next run or on demand. */
const BUDGET_MS = 50_000;

/**
 * Nightly matching (CLAUDE.md §10), called by Supabase Cron with CRON_SECRET.
 * Users with the oldest recommendations go first. Returns counts only.
 */
async function handle(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  if (!db)
    return NextResponse.json({ error: "not configured" }, { status: 503 });

  const started = Date.now();
  const { data: cvs } = await db
    .from("cv_documents")
    .select("user_id")
    .eq("kind", "original")
    .not("analysis", "is", null)
    .limit(5000);
  const userIds = [...new Set((cvs ?? []).map((c) => c.user_id))];
  const { data: profiles } = userIds.length
    ? await db
        .from("profiles")
        .select("user_id, updated_at")
        .in("user_id", userIds)
        .order("updated_at")
    : { data: [] };

  const stats = { users: userIds.length, refreshed: 0, failed: 0, left: 0 };
  for (const { user_id } of profiles ?? []) {
    if (Date.now() - started > BUDGET_MS) {
      stats.left++;
      continue;
    }
    const result = await refreshMatches(db, user_id);
    if (result.status === "ok") stats.refreshed++;
    else if (result.status === "error") stats.failed++;
  }
  console.info(`[cron/matches] ${JSON.stringify(stats)}`);
  return NextResponse.json(
    { ok: stats.failed === 0, ...stats },
    { status: stats.failed ? 500 : 200 },
  );
}

export const GET = handle;
export const POST = handle;
