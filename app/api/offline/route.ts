import { NextResponse } from "next/server";
import { cvProfileSchema } from "@/lib/cv/schema";
import type { OfflineJob, OfflineSnapshot } from "@/lib/offline/snapshot";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The user's offline snapshot: saved offers and last CV (RLS: own rows only).
 * The phone stores it in IndexedDB; it is never cached by the service worker.
 */
export async function GET() {
  const supabase = await createClient();
  if (!supabase)
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [{ data: saved }, { data: cvs }, { data: profile }] = await Promise.all(
    [
      supabase
        .from("saved_jobs")
        .select(
          "created_at, jobs(id, title, company, city, contract_type, salary_min, salary_max, description, apply_url, published_at, expires_at)",
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("cv_documents")
        .select("kind, structured, created_at")
        .in("kind", ["improved", "original"])
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", userId)
        .maybeSingle(),
    ],
  );

  const jobs: OfflineJob[] = (saved ?? []).flatMap((row) => {
    const j = row.jobs as unknown as {
      id: string;
      title: string;
      company: string | null;
      city: string | null;
      contract_type: string | null;
      salary_min: number | null;
      salary_max: number | null;
      description: string | null;
      apply_url: string | null;
      published_at: string | null;
      expires_at: string | null;
    } | null;
    if (!j) return [];
    return [
      {
        id: j.id,
        title: j.title,
        company: j.company,
        city: j.city,
        contractType: j.contract_type,
        salaryMin: j.salary_min,
        salaryMax: j.salary_max,
        description: j.description ? j.description.slice(0, 6000) : null,
        applyUrl: j.apply_url,
        publishedAt: j.published_at,
        expiresAt: j.expires_at,
      },
    ];
  });

  // The improved CV first, otherwise the CV as read from the user's file.
  const cvRow =
    (cvs ?? []).find((c) => c.kind === "improved") ??
    (cvs ?? []).find((c) => c.kind === "original");
  const cv = cvRow ? cvProfileSchema.safeParse(cvRow.structured) : null;

  const snapshot: OfflineSnapshot = {
    version: 1,
    savedAt: new Date().toISOString(),
    firstName: profile?.full_name?.split(" ")[0] ?? null,
    jobs,
    cv: cv?.success ? cv.data : null,
  };
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
