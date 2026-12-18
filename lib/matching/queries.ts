import { cvProfileSchema } from "@/lib/cv/schema";
import { createClient } from "@/lib/supabase/server";
import { needsRefresh } from "./freshness";
import { groupSameOffers } from "./group";
import {
  loadMatchInputs,
  refreshMatches,
  scoreJob,
  similarities,
} from "./refresh";
import { EARLY, isEarlyApplicant, shortReasons } from "./highlights";
import {
  applyOfferFilters,
  parseOfferFilters,
  parseSort,
} from "./offer-filters";
import {
  pickFilters,
  type AlertFrequency,
  type SavedFilterValues,
} from "./saved-filters";
import type { MatchReason } from "./score";

const DAY = 86_400_000;

const JOB_CARD_FIELDS =
  "id, title, company, city, contract_type, salary_min, salary_max, published_at, expires_at, is_suspicious, skills, experience_level" as const;

export type JobCard = {
  id: string;
  title: string;
  company: string | null;
  city: string | null;
  contractType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  publishedAt: string | null;
  isSuspicious: boolean;
  score: number | null;
  reasons: MatchReason[];
  saved: boolean;
  /** Other cities of the same offer (same title + company), shown on one card. */
  otherCities: string[];
  /** 2 or 3 short facts for the list ("Compétence Excel trouvée", "Salaire indiqué"). */
  highlights: MatchReason[];
  /** Recent offer with few JobRadar applicants. */
  earlyApplicant: boolean;
};

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { supabase, userId } : null;
}

/**
 * Recomputes the user's recommendations when they are missing, older than a day,
 * or older than their CV (e.g. right after the CV was improved). The nightly job
 * keeps everyone else up to date.
 */
export async function ensureFreshMatches(): Promise<
  "ok" | "no-cv" | "error" | "unavailable"
> {
  const s = await session();
  if (!s) return "unavailable";
  const { supabase, userId } = s;
  const [{ data: profile }, { count }, { data: cv }] = await Promise.all([
    supabase
      .from("profiles")
      .select("updated_at, matches_refreshed_at, prefs_updated_at")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase.from("job_matches").select("id", { count: "exact", head: true }),
    supabase
      .from("cv_documents")
      .select("updated_at")
      .in("kind", ["improved", "original"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (!cv) return "no-cv";
  const stale = needsRefresh({
    hasMatches: !!count,
    refreshedAt: profile?.matches_refreshed_at ?? profile?.updated_at ?? null,
    cvUpdatedAt: cv.updated_at,
    prefsUpdatedAt: profile?.prefs_updated_at ?? null,
  });
  if (!stale) return "ok";
  const result = await refreshMatches(supabase, userId);
  if (result.status === "error")
    console.warn(`[matching] refresh failed: ${result.error}`);
  return result.status;
}

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  city: string | null;
  contract_type: string | null;
  salary_min: number | null;
  salary_max: number | null;
  published_at: string | null;
  is_suspicious: boolean;
};

const toCard = (
  job: JobRow,
  score: number | null,
  reasons: MatchReason[],
  saved: boolean,
): JobCard => ({
  id: job.id,
  title: job.title,
  company: job.company,
  city: job.city,
  contractType: job.contract_type,
  salaryMin: job.salary_min,
  salaryMax: job.salary_max,
  publishedAt: job.published_at,
  isSuspicious: job.is_suspicious,
  score: job.is_suspicious ? null : score,
  reasons,
  saved,
  otherCities: [],
  highlights: [],
  earlyApplicant: false,
});

export type Dashboard = {
  firstName: string | null;
  hasCv: boolean;
  /** How many of the listed cards were never opened. */
  newListed: number;
  applications: number;
  interviews: number;
  cvScore: number | null;
  best: JobCard[];
};

export async function getDashboard(): Promise<Dashboard | null> {
  const s = await session();
  if (!s) return null;
  const { supabase, userId } = s;
  const weekAgo = new Date(Date.now() - 7 * DAY).toISOString();
  const now = new Date().toISOString();
  const [profile, matches, apps, interviews, cvs, saved] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("job_matches")
      .select(`score, reasons, seen_at, job:jobs!inner(${JOB_CARD_FIELDS})`)
      .is("dismissed_at", null)
      .gt("job.expires_at", now)
      .order("score", { ascending: false })
      .limit(12),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .gte("created_at", weekAgo),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "interview"),
    supabase
      .from("cv_documents")
      .select("kind, score, structured")
      .in("kind", ["improved", "original"])
      .order("updated_at", { ascending: false })
      .limit(4),
    supabase.from("saved_jobs").select("job_id"),
  ]);
  const improved = cvs.data?.find((c) => c.kind === "improved");
  const cvRow = improved ?? cvs.data?.find((c) => c.kind === "original");
  const cvProfile = cvRow ? cvProfileSchema.safeParse(cvRow.structured) : null;
  const fullName =
    profile.data?.full_name ??
    (cvProfile?.success ? cvProfile.data.identity.fullName : null);
  const savedIds = new Set((saved.data ?? []).map((r) => r.job_id));
  const unseenIds = new Set(
    (matches.data ?? []).filter((m) => !m.seen_at).map((m) => m.job.id),
  );
  const best = groupSameOffers(
    (matches.data ?? []).map((m) =>
      toCard(
        m.job,
        m.score,
        (m.reasons ?? []) as MatchReason[],
        savedIds.has(m.job.id),
      ),
    ),
  ).slice(0, 3);
  return {
    firstName: fullName?.split(" ")[0] ?? null,
    hasCv: Boolean(cvs.data?.length),
    applications: apps.count ?? 0,
    interviews: interviews.count ?? 0,
    cvScore: cvRow?.score ?? null,
    newListed: best.filter((c) => unseenIds.has(c.id)).length,
    best,
  };
}

/** Raw /offres parameters; each one is checked by parseOfferFilters (M6). */
export type OfferFilters = Partial<
  Record<
    | "q"
    | "contrat"
    | "ville"
    | "recent"
    | "salaire"
    | "mode"
    | "niveau"
    | "secteur"
    | "suspectes"
    | "tri"
    | "favoris",
    string
  >
>;

export async function getOffers(
  raw: OfferFilters,
): Promise<{ total: number; jobs: JobCard[]; personalised: boolean } | null> {
  const s = await session();
  if (!s) return null;
  const { supabase, userId } = s;
  const filters = parseOfferFilters(raw);
  const sort = parseSort(raw.tri);
  const [{ data: savedRows }, { data: dismissedRows }] = await Promise.all([
    supabase.from("saved_jobs").select("job_id"),
    supabase
      .from("job_matches")
      .select("job_id")
      .not("dismissed_at", "is", null)
      .limit(1000),
  ]);
  const savedIds = new Set((savedRows ?? []).map((r) => r.job_id));
  // "Pas pour moi": hidden from the list, except in the favourites the user chose.
  const dismissedIds = new Set((dismissedRows ?? []).map((r) => r.job_id));

  let query = applyOfferFilters(
    supabase
      .from("jobs")
      .select(JOB_CARD_FIELDS, { count: "exact" })
      .is("owner_id", null)
      .eq("status", "published")
      .gt("expires_at", new Date().toISOString()),
    filters,
  );
  if (raw.favoris === "1")
    query = query.in(
      "id",
      savedIds.size ? [...savedIds] : ["00000000-0000-0000-0000-000000000000"],
    );
  const { data: jobs, count } = await (
    sort === "salaire"
      ? query
          .order("salary_max", { ascending: false, nullsFirst: false })
          .order("published_at", { ascending: false })
      : query.order("published_at", { ascending: false })
  ).limit(60);
  const all = jobs ?? [];
  const list =
    raw.favoris === "1" ? all : all.filter((j) => !dismissedIds.has(j.id));
  const inputs = await loadMatchInputs(supabase, userId);
  const sims = list.length
    ? await similarities(
        supabase,
        userId,
        list.map((j) => j.id),
      ).catch(() => new Map<string, number>())
    : new Map<string, number>();
  const personalised = sims.size > 0;
  const now = new Date();
  const applicants = await applicantCounts(
    supabase,
    list
      .filter(
        (j) =>
          j.published_at &&
          now.getTime() - Date.parse(j.published_at) <=
            EARLY.maxHours * 3_600_000,
      )
      .map((j) => j.id),
  );
  const cards = list.map((job) => {
    const sim = sims.get(job.id);
    const result =
      sim === undefined || job.is_suspicious
        ? null
        : scoreJob(inputs.profile, job, sim, now);
    const card = toCard(
      job,
      result?.score ?? null,
      result?.reasons ?? [],
      savedIds.has(job.id),
    );
    if (job.is_suspicious) return card;
    return {
      ...card,
      highlights: shortReasons(inputs.hasCv ? inputs.profile : null, {
        city: job.city,
        skills: job.skills,
        salaryMin: job.salary_min,
        salaryMax: job.salary_max,
        contractType: job.contract_type,
      }),
      earlyApplicant: isEarlyApplicant(
        job.published_at,
        applicants.ok ? (applicants.counts.get(job.id) ?? 0) : null,
        now,
      ),
    };
  });
  if (sort === "pertinence") {
    cards.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  }
  const grouped = groupSameOffers(cards);
  return {
    total: Math.max(
      0,
      (count ?? all.length) -
        (all.length - list.length) -
        (cards.length - grouped.length),
    ),
    jobs: grouped,
    personalised,
  };
}

/**
 * How many JobRadar users prepared or sent an application to each offer (numbers
 * only); an offer missing from the answer has none. When the count fails, no offer
 * is called "Candidat précoce".
 */
async function applicantCounts(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  ids: string[],
): Promise<{ ok: boolean; counts: Map<string, number> }> {
  const counts = new Map<string, number>();
  if (!ids.length) return { ok: true, counts };
  const { data, error } = await supabase.rpc("job_applicant_counts", {
    p_job_ids: ids.slice(0, 100),
  });
  if (error) return { ok: false, counts };
  for (const row of data ?? []) counts.set(row.job_id, row.applicants);
  return { ok: true, counts };
}

export type OfferDetail = JobCard & {
  description: string | null;
  applyUrl: string | null;
  skills: string[];
  category: string | null;
  trustScore: number;
  scamSignals: string[];
  expiresAt: string | null;
  /** External offer added by the user (private to them). */
  isExternal: boolean;
  contact: string | null;
  hidden: boolean;
  /** M5 · Offer published by a company on JobRadar. */
  companyId: string | null;
  missions: string | null;
  requirements: string | null;
  workMode: string | null;
  applyMode: string | null;
  applyEmail: string | null;
  status: string;
};

export async function getOffer(id: string): Promise<OfferDetail | null> {
  const s = await session();
  if (!s) return null;
  const { supabase, userId } = s;
  const { data: job } = await supabase
    .from("jobs")
    .select(
      `${JOB_CARD_FIELDS}, description, apply_url, category, trust_score, scam_signals, owner_id, contact, owner_hidden_at, company_id, missions, requirements, work_mode, apply_mode, apply_email, status`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!job) return null;
  const [{ data: saved }, inputs, sims] = await Promise.all([
    supabase.from("saved_jobs").select("id").eq("job_id", id).maybeSingle(),
    loadMatchInputs(supabase, userId),
    similarities(supabase, userId, [id]).catch(() => new Map<string, number>()),
  ]);
  const sim = sims.get(id);
  const result =
    sim === undefined || job.is_suspicious
      ? null
      : scoreJob(inputs.profile, job, sim);
  const recent =
    !!job.published_at &&
    Date.now() - Date.parse(job.published_at) <= EARLY.maxHours * 3_600_000;
  const applicants = recent
    ? await applicantCounts(supabase, [id])
    : { ok: false, counts: new Map<string, number>() };
  // Opening an offer marks the recommendation as seen (no-op if it is not one).
  await supabase
    .from("job_matches")
    .update({ seen_at: new Date().toISOString() })
    .eq("job_id", id)
    .is("seen_at", null);
  return {
    ...toCard(
      job,
      result?.score ?? null,
      result?.reasons ?? [],
      Boolean(saved),
    ),
    earlyApplicant:
      !job.is_suspicious &&
      isEarlyApplicant(
        job.published_at,
        applicants.ok ? (applicants.counts.get(id) ?? 0) : null,
      ),
    description: job.description,
    applyUrl: job.apply_url,
    skills: job.skills,
    category: job.category,
    trustScore: job.trust_score,
    scamSignals: job.scam_signals,
    expiresAt: job.expires_at,
    isExternal: job.owner_id !== null,
    contact: job.contact,
    hidden: job.owner_hidden_at !== null,
    companyId: job.company_id,
    missions: job.missions,
    requirements: job.requirements,
    workMode: job.work_mode,
    applyMode: job.apply_mode,
    applyEmail: job.apply_email,
    status: job.status,
  };
}

export type ExternalOffers = {
  visible: JobCard[];
  hidden: JobCard[];
  /** False when the user has no CV yet: no score can be computed. */
  personalised: boolean;
};

/** The user's own external offers (RLS: only theirs), newest first, with their score. */
export async function getExternalOffers(): Promise<ExternalOffers | null> {
  const s = await session();
  if (!s) return null;
  const { supabase, userId } = s;
  const [{ data: rows }, { data: savedRows }] = await Promise.all([
    supabase
      .from("jobs")
      .select(`${JOB_CARD_FIELDS}, owner_hidden_at`)
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("saved_jobs").select("job_id"),
  ]);
  const list = rows ?? [];
  const savedIds = new Set((savedRows ?? []).map((r) => r.job_id));
  const [inputs, sims] = await Promise.all([
    loadMatchInputs(supabase, userId),
    list.length
      ? similarities(
          supabase,
          userId,
          list.map((j) => j.id),
        ).catch(() => new Map<string, number>())
      : Promise.resolve(new Map<string, number>()),
  ]);
  const now = new Date();
  const cards = list.map((job) => {
    const sim = sims.get(job.id);
    const result =
      sim === undefined || job.is_suspicious
        ? null
        : scoreJob(inputs.profile, job, sim, now);
    return {
      card: toCard(
        job,
        result?.score ?? null,
        result?.reasons ?? [],
        savedIds.has(job.id),
      ),
      hidden: job.owner_hidden_at !== null,
    };
  });
  return {
    visible: cards.filter((c) => !c.hidden).map((c) => c.card),
    hidden: cards.filter((c) => c.hidden).map((c) => c.card),
    personalised: inputs.hasCv,
  };
}

export type SavedFilter = {
  id: string;
  name: string;
  filters: SavedFilterValues;
  alertFrequency: AlertFrequency;
  alertPush: boolean;
  alertEmail: boolean;
};

/** The user's saved filters (RLS: their own), oldest first, and their plan's cap. */
export async function getSavedFilters(): Promise<{
  filters: SavedFilter[];
  max: number | null;
} | null> {
  const s = await session();
  if (!s) return null;
  const now = new Date().toISOString();
  const [{ data: rows }, { data: subs }, { data: plans }] = await Promise.all([
    s.supabase
      .from("saved_filters")
      .select("id, name, filters, alert_frequency, alert_push, alert_email")
      .order("created_at")
      .limit(50),
    s.supabase
      .from("subscriptions")
      .select("plan")
      .eq("user_id", s.userId)
      .lte("starts_at", now)
      .gt("ends_at", now)
      .order("ends_at", { ascending: false })
      .limit(1),
    s.supabase.from("plans").select("code, limits"),
  ]);
  const plan = subs?.[0]?.plan ?? "free";
  const limits = (plans?.find((p) => p.code === plan)?.limits ?? {}) as Record<
    string,
    unknown
  >;
  const max =
    typeof limits.saved_filters_max === "number"
      ? limits.saved_filters_max
      : null;
  return {
    filters: (rows ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      filters: pickFilters((r.filters ?? {}) as Record<string, unknown>),
      alertFrequency: r.alert_frequency as AlertFrequency,
      alertPush: r.alert_push,
      alertEmail: r.alert_email,
    })),
    max,
  };
}
