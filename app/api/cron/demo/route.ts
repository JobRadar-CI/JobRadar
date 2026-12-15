import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron";
import { resetRecruiterDemo } from "@/lib/demo/recruiter-reset";
import { resetDemoAccount } from "@/lib/demo/reset";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Demo accounts reset (candidate, and recruiter since M5), called by Supabase Cron (CRON_SECRET bearer):
 * `?mode=full` every night, `?mode=password` every hour. Returns counts only.
 */
async function handle(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  if (!db)
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  const mode =
    request.nextUrl.searchParams.get("mode") === "full" ? "full" : "password";
  const result = await resetDemoAccount(db, mode);
  // M5 · Recruiter demo: fictional company, offers and candidates.
  const recruiter = await resetRecruiterDemo(db, mode);
  console.info(`[cron/demo] ${JSON.stringify({ result, recruiter })}`);
  return NextResponse.json(
    { ...result, recruiter },
    { status: result.ok && recruiter.ok ? 200 : 500 },
  );
}

export const GET = handle;
export const POST = handle;
