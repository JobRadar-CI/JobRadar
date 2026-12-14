import type { SupabaseClient } from "@supabase/supabase-js";
import { reminderFor } from "@/lib/applications/display";
import { tailorCv, writeDrafts } from "@/lib/applications/writer";
import { analyzeCv } from "@/lib/cv/analyze";
import { getCvExtractor } from "@/lib/cv/extractor";
import { rewriteCv, scoreAfter } from "@/lib/cv/rewrite";
import { toJson } from "@/lib/cv/store";
import { getEmbedder } from "@/lib/jobs/embed";
import { getJobEnricher } from "@/lib/jobs/enrich";
import { runJobsPipeline } from "@/lib/jobs/pipeline";
import { demoSource } from "@/lib/jobs/sources/demo";
import type { JobSourceAdapter } from "@/lib/jobs/types";
import { refreshMatches } from "@/lib/matching/refresh";
import type { Database } from "@/lib/supabase/database.types";
import { demoAccount } from "./config";
import { DEMO_CV_TEXT, DEMO_PROFILE } from "./data";

type Db = SupabaseClient<Database>;

export type DemoResetResult =
  | { ok: true; mode: "password" | "full"; jobs?: number; matches?: number }
  | { ok: false; error: string };

/** Personal tables emptied at each full reset (the profile row is kept and refilled). */
const USER_TABLES = [
  "applications",
  "saved_jobs",
  "job_matches",
  "conversations",
  "cv_documents",
  "usage_counters",
  "push_subscriptions",
  "subscriptions",
  "payments",
] as const;

/** Finds the demo user, creating it the first time. */
async function demoUserId(db: Db, email: string, password: string) {
  const { data: flagged } = await db
    .from("profiles")
    .select("user_id")
    .eq("is_demo", true)
    .maybeSingle();
  if (flagged) return flagged.user_id;

  const created = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: DEMO_PROFILE.full_name },
  });
  if (created.data.user) return created.data.user.id;
  // Already created but not flagged yet (interrupted first run): look it up.
  for (let page = 1; page <= 20; page++) {
    const { data } = await db.auth.admin.listUsers({ page, perPage: 100 });
    const found = data?.users.find((u) => u.email === email);
    if (found) return found.id;
    if (!data || data.users.length < 100) break;
  }
  throw new Error(`demo user unavailable: ${created.error?.code ?? "unknown"}`);
}

/**
 * Scheduled task only (service role, CLAUDE.md §4). "password" re-sets the password
 * (a visitor may have changed it); "full" also rebuilds the fictional content:
 * profile, CV, improved CV, recommendations, saved offers and two applications.
 */
export async function resetDemoAccount(
  db: Db,
  mode: "password" | "full",
  env: Record<string, string | undefined> = process.env,
): Promise<DemoResetResult> {
  const account = demoAccount(env);
  if (!account) return { ok: false, error: "demo account not configured" };
  try {
    const userId = await demoUserId(db, account.email, account.password);
    const { error: pwError } = await db.auth.admin.updateUserById(userId, {
      password: account.password,
      email: account.email,
      email_confirm: true,
    });
    if (pwError)
      throw new Error(`password reset failed: ${pwError.code ?? "unknown"}`);
    await db.from("profiles").update({ is_demo: true }).eq("user_id", userId);
    if (mode === "password") return { ok: true, mode };

    // Fictional offers. In production they are kept for the demo account only.
    const production = env.VERCEL_ENV === "production";
    let jobs: number | undefined;
    if (production) {
      const result = await runJobsPipeline({
        db,
        source: demoSource as JobSourceAdapter,
        enricher: getJobEnricher(),
        embedder: getEmbedder(),
        demoOnly: true,
      });
      jobs = result.stats.saved;
    }

    // External offers the visitors added (private rows of jobs).
    await db.from("jobs").delete().eq("owner_id", userId);

    // Empty the personal data, files included.
    for (const table of USER_TABLES) {
      const { error } = await db.from(table).delete().eq("user_id", userId);
      if (error)
        throw new Error(`clear ${table} failed: ${error.code ?? "unknown"}`);
    }
    const { data: files } = await db.storage
      .from("cv")
      .list(userId, { limit: 100 });
    if (files?.length) {
      await db.storage
        .from("cv")
        .remove(files.map((f) => `${userId}/${f.name}`));
    }

    const now = new Date();
    await db
      .from("profiles")
      .update({
        ...DEMO_PROFILE,
        consent_ai_at: now.toISOString(),
        is_demo: true,
      })
      .eq("user_id", userId);

    // The CV, read and scored exactly like an uploaded one.
    const structured = await getCvExtractor().extract({ text: DEMO_CV_TEXT });
    const analysis = analyzeCv({
      profile: structured,
      text: DEMO_CV_TEXT,
      pages: 1,
      source: "pdf",
    });
    const { data: original, error: cvError } = await db
      .from("cv_documents")
      .insert({
        user_id: userId,
        kind: "original",
        extracted_text: DEMO_CV_TEXT,
        structured: toJson(structured),
        score: analysis.score,
        analysis: toJson(analysis),
        analyzed_at: now.toISOString(),
      })
      .select("id")
      .single();
    if (cvError || !original)
      throw new Error(`demo CV failed: ${cvError?.code ?? "unknown"}`);

    const { profile: improved, changes } = rewriteCv({
      original: structured,
      analysis,
      answers: {},
      account: {
        fullName: DEMO_PROFILE.full_name,
        city: DEMO_PROFILE.city,
        phone: null,
        email: null,
      },
    });
    await db.from("cv_documents").insert({
      user_id: userId,
      kind: "improved",
      based_on: original.id,
      structured: toJson(improved),
      changes: toJson(changes),
      score: scoreAfter(improved),
    });

    const matched = await refreshMatches(db, userId, now);

    // Two saved offers and two applications on the best recommendations.
    const { data: top } = await db
      .from("job_matches")
      .select("job_id, jobs!inner(title, company, city, skills, is_suspicious)")
      .eq("user_id", userId)
      .eq("jobs.is_suspicious", false)
      .order("score", { ascending: false })
      .limit(4);
    const best = top ?? [];
    if (best.length) {
      await db
        .from("saved_jobs")
        .insert(
          best.slice(0, 2).map((m) => ({ user_id: userId, job_id: m.job_id })),
        );
    }
    const statuses = ["sent", "interview"] as const;
    for (const [i, match] of best.slice(2, 4).entries()) {
      const job = {
        title: match.jobs.title,
        company: match.jobs.company,
        city: match.jobs.city,
        skills: match.jobs.skills,
      };
      const { profile: tailored } = tailorCv(improved, job);
      const drafts = writeDrafts(improved, job);
      const { data: cv } = await db
        .from("cv_documents")
        .insert({
          user_id: userId,
          kind: "tailored",
          job_id: match.job_id,
          title: [job.title, job.company].filter(Boolean).join(" · "),
          structured: toJson(tailored),
          score: scoreAfter(tailored),
        })
        .select("id")
        .single();
      const status = statuses[i]!;
      await db.from("applications").insert({
        user_id: userId,
        job_id: match.job_id,
        status,
        cv_document_id: cv?.id ?? null,
        cover_letter: drafts.letters.standard,
        drafts: toJson(drafts),
        sent_at: new Date(now.getTime() - (i + 3) * 86_400_000).toISOString(),
        next_reminder_at: reminderFor(status, now),
      });
    }

    return {
      ok: true,
      mode,
      jobs,
      matches: matched.status === "ok" ? matched.matches : 0,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "unknown",
    };
  }
}
