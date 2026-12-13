import type { SupabaseClient } from "@supabase/supabase-js";
import { cvProfileSchema, type CvProfile } from "@/lib/cv/schema";
import { getEmbedder, toPgVector } from "@/lib/jobs/embed";
import type { Database, Json } from "@/lib/supabase/database.types";
import { buildMatchProfile, profileEmbeddingText } from "./profile";
import { scoreMatch, type MatchProfile } from "./score";

type Db = SupabaseClient<Database>;

/** Recommendations kept per user. */
export const MATCHES_PER_USER = 50;
const CANDIDATES = 120;

export type RefreshResult =
  | { status: "ok"; matches: number }
  | { status: "no-cv" }
  | { status: "error"; error: string };

/** The user's best CV for matching: the improved one, else the original. */
export async function loadMatchInputs(db: Db, userId: string) {
  const [{ data: account }, { data: cvs }] = await Promise.all([
    db
      .from("profiles")
      .select(
        "city, mobility, target_role, target_roles, contract_types, years_experience",
      )
      .eq("user_id", userId)
      .maybeSingle(),
    db
      .from("cv_documents")
      .select("kind, structured, answers, analysis, updated_at")
      .eq("user_id", userId)
      .in("kind", ["improved", "original"])
      .order("updated_at", { ascending: false })
      .limit(6),
  ]);
  const usable = (cvs ?? []).filter(
    (c) => c.kind === "improved" || c.analysis !== null,
  );
  const best = usable.find((c) => c.kind === "improved") ?? usable[0] ?? null;
  const original = usable.find((c) => c.kind === "original");
  const parsed = best ? cvProfileSchema.safeParse(best.structured) : null;
  const cv: CvProfile | null = parsed?.success ? parsed.data : null;
  const answers = (original?.answers ?? {}) as Record<string, string>;
  return {
    hasCv: usable.length > 0,
    cv,
    cvUpdatedAt: best?.updated_at ?? null,
    profile: buildMatchProfile(
      cv,
      {
        city: account?.city ?? null,
        mobility: account?.mobility ?? null,
        targetRole: account?.target_role ?? null,
        targetRoles: account?.target_roles ?? [],
        contracts: account?.contract_types ?? [],
        yearsExperience: account?.years_experience ?? null,
      },
      answers,
    ),
  };
}

/** Similarity of given offers (or the nearest ones) to the user's stored profile embedding. */
export async function similarities(db: Db, userId: string, jobIds?: string[]) {
  const { data, error } = await db.rpc("match_jobs", {
    p_user_id: userId,
    p_limit: jobIds ? Math.max(1, jobIds.length) : CANDIDATES,
    ...(jobIds ? { p_job_ids: jobIds } : {}),
  });
  if (error) throw new Error(`match_jobs failed: ${error.code ?? "unknown"}`);
  return new Map((data ?? []).map((r) => [r.job_id, r.similarity]));
}

export type ScorableJob = {
  id: string;
  title: string;
  city: string | null;
  contract_type: string | null;
  experience_level: string | null;
  published_at: string | null;
  skills: string[];
};

export function scoreJob(
  profile: MatchProfile,
  job: ScorableJob,
  similarity: number,
  now = new Date(),
) {
  return scoreMatch(
    profile,
    {
      title: job.title,
      city: job.city,
      contractType: job.contract_type,
      experienceLevel: job.experience_level,
      publishedAt: job.published_at ? new Date(job.published_at) : null,
      skills: job.skills,
    },
    similarity,
    now,
  );
}

/**
 * Recomputes one user's recommendations: profile embedding → nearest live offers →
 * rule score with reasons → `job_matches` (dismissed offers are kept dismissed).
 * Works with the user's own session (on demand) or the service role (nightly job).
 */
export async function refreshMatches(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<RefreshResult> {
  try {
    const inputs = await loadMatchInputs(db, userId);
    if (!inputs.hasCv) return { status: "no-cv" };

    const [vector] = await getEmbedder().embed([
      profileEmbeddingText(inputs.cv, inputs.profile),
    ]);
    const { error: embedError } = await db
      .from("profiles")
      .update({
        embedding: toPgVector(vector!),
        matches_refreshed_at: now.toISOString(),
      })
      .eq("user_id", userId);
    if (embedError)
      throw new Error(
        `profile embedding not saved: ${embedError.code ?? "unknown"}`,
      );

    const sims = await similarities(db, userId);
    const ids = [...sims.keys()];
    const { data: jobs } = ids.length
      ? await db
          .from("jobs")
          .select(
            "id, title, city, contract_type, experience_level, published_at, skills",
          )
          .in("id", ids)
      : { data: [] };

    const scored = (jobs ?? [])
      .map((job) => ({
        job,
        result: scoreJob(inputs.profile, job, sims.get(job.id) ?? 0, now),
      }))
      .sort((a, b) => b.result.score - a.result.score)
      .slice(0, MATCHES_PER_USER);

    if (scored.length) {
      const { error } = await db.from("job_matches").upsert(
        scored.map(({ job, result }) => ({
          user_id: userId,
          job_id: job.id,
          score: result.score,
          reasons: result.reasons as unknown as NonNullable<Json>,
        })),
        { onConflict: "user_id,job_id" },
      );
      if (error)
        throw new Error(`matches not saved: ${error.code ?? "unknown"}`);
    }

    // Drop recommendations that fell out of the list, except the dismissed ones.
    let stale = db
      .from("job_matches")
      .delete()
      .eq("user_id", userId)
      .is("dismissed_at", null);
    if (scored.length)
      stale = stale.not(
        "job_id",
        "in",
        `(${scored.map((s) => s.job.id).join(",")})`,
      );
    await stale;

    return { status: "ok", matches: scored.length };
  } catch (cause) {
    return {
      status: "error",
      error: cause instanceof Error ? cause.message : "unknown error",
    };
  }
}
