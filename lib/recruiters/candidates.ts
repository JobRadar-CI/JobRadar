import { cvProfileSchema, type CvProfile } from "@/lib/cv/schema";
import { buildMatchProfile, type AccountFields } from "@/lib/matching/profile";
import { scoreJob } from "@/lib/matching/refresh";
import type { MatchProfile, MatchReason } from "@/lib/matching/score";
import { stageSchema, type Stage } from "./pipeline";
import type { RecruiterSpace } from "./queries";

/** M5 · Applications received by a company, as its recruiters see them. */

const INBOUND_FIELDS =
  "id, job_id, status, candidate_name, candidate_email, candidate_phone, candidate_city, cv, match_profile, similarity, cover_letter, answers, note, interview_at, interview_place, seen_at, shared_at, status_changed_at" as const;
const JOB_FIELDS =
  "id, title, city, contract_type, experience_level, published_at, skills" as const;

type JobRow = {
  id: string;
  title: string;
  city: string | null;
  contract_type: string | null;
  experience_level: string | null;
  published_at: string | null;
  skills: string[];
};

export type Candidate = {
  id: string;
  jobId: string;
  jobTitle: string;
  stage: Stage;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
  headline: string | null;
  cv: CvProfile | null;
  score: number | null;
  reasons: MatchReason[];
  coverLetter: string | null;
  answers: Array<{ question: string; answer: string }>;
  note: string | null;
  interviewAt: string | null;
  interviewPlace: string | null;
  seenAt: string | null;
  sharedAt: string;
  stageChangedAt: string;
};

type InboundRow = {
  id: string;
  job_id: string;
  status: string;
  candidate_name: string | null;
  candidate_email: string | null;
  candidate_phone: string | null;
  candidate_city: string | null;
  cv: unknown;
  match_profile: unknown;
  similarity: number | null;
  cover_letter: string | null;
  answers: unknown;
  note: string | null;
  interview_at: string | null;
  interview_place: string | null;
  seen_at: string | null;
  shared_at: string;
  status_changed_at: string;
};

function account(raw: unknown): AccountFields {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const str = (v: unknown) => (typeof v === "string" ? v : null);
  const list = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return {
    city: str(o.city),
    mobility: str(o.mobility),
    targetRole: str(o.targetRole),
    targetRoles: list(o.targetRoles),
    contracts: list(o.contracts),
    yearsExperience:
      typeof o.yearsExperience === "number" ? o.yearsExperience : null,
  };
}

function radarAnswers(raw: unknown): Record<string, string> {
  const answers =
    raw && typeof raw === "object" && "answers" in raw ? raw.answers : null;
  if (!answers || typeof answers !== "object") return {};
  return Object.fromEntries(
    Object.entries(answers).filter(
      (e): e is [string, string] => typeof e[1] === "string",
    ),
  );
}

function answersOf(raw: unknown): Candidate["answers"] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((a) =>
    a && typeof a === "object" && "question" in a && "answer" in a
      ? [{ question: String(a.question), answer: String(a.answer) }]
      : [],
  );
}

const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const town = (v: string | null) => fold(v?.split(/[·,]/)[0] ?? "");

/** Facts for the recruiter (the candidate's own reasons speak to the candidate). */
export function recruiterReasons(
  profile: MatchProfile,
  job: JobRow | undefined,
): MatchReason[] {
  if (!job) return [];
  const reasons: MatchReason[] = [];
  const mine = new Set(profile.skills.map(fold));
  const have = job.skills.filter((s) => mine.has(fold(s)));
  const missing = job.skills.filter((s) => !mine.has(fold(s)));
  if (job.skills.length)
    reasons.push({
      ok: have.length > 0,
      text: `Compétences demandées : ${have.length} sur ${job.skills.length}${have.length ? ` (${have.slice(0, 4).join(", ")})` : ""}`,
    });
  if (missing.length)
    reasons.push({
      ok: false,
      text: `Non mentionné dans le CV : ${missing.slice(0, 3).join(", ")}`,
    });
  if (profile.city) {
    const same = town(profile.city) === town(job.city);
    reasons.push({
      ok: same,
      text: same
        ? `Habite à ${profile.city}`
        : `Habite à ${profile.city} (poste à ${job.city ?? "?"})`,
    });
  }
  if (profile.yearsExperience !== null)
    reasons.push({
      ok: profile.yearsExperience >= 1,
      text: `${profile.yearsExperience} an${profile.yearsExperience > 1 ? "s" : ""} d’expérience`,
    });
  if (job.contract_type && profile.contracts.length)
    reasons.push({
      ok: (profile.contracts as string[]).includes(job.contract_type),
      text: `Cherche : ${profile.contracts.join(", ")}`,
    });
  return reasons;
}

/** Same score the candidate saw: snapshot profile + similarity, rules of lib/matching. */
export function toCandidate(
  r: InboundRow,
  job: JobRow | undefined,
  now = new Date(),
): Candidate {
  const parsed = cvProfileSchema.safeParse(r.cv);
  const cv = parsed.success ? parsed.data : null;
  const profile = buildMatchProfile(
    cv,
    account(r.match_profile),
    radarAnswers(r.match_profile),
  );
  const result =
    job && r.similarity !== null
      ? scoreJob(profile, job, r.similarity, now)
      : null;
  return {
    id: r.id,
    jobId: r.job_id,
    jobTitle: job?.title ?? "Offre",
    stage: stageSchema.catch("new").parse(r.status),
    name: r.candidate_name ?? cv?.identity.fullName ?? "Candidat",
    email: r.candidate_email,
    phone: r.candidate_phone,
    city: r.candidate_city ?? cv?.identity.city ?? null,
    headline: profile.headline,
    cv,
    score: result?.score ?? null,
    reasons: recruiterReasons(profile, job),
    coverLetter: r.cover_letter,
    answers: answersOf(r.answers),
    note: r.note,
    interviewAt: r.interview_at,
    interviewPlace: r.interview_place,
    seenAt: r.seen_at,
    sharedAt: r.shared_at,
    stageChangedAt: r.status_changed_at,
  };
}

/** Best match first; candidates without a score after, newest first. */
export function byScore(a: Candidate, b: Candidate): number {
  if (a.score !== b.score) return (b.score ?? -1) - (a.score ?? -1);
  return Date.parse(b.sharedAt) - Date.parse(a.sharedAt);
}

async function jobsById(space: RecruiterSpace, ids: string[]) {
  if (!ids.length) return new Map<string, JobRow>();
  const { data } = await space.db
    .from("jobs")
    .select(JOB_FIELDS)
    .in("id", ids)
    .eq("company_id", space.company.id);
  return new Map((data ?? []).map((j) => [j.id, j]));
}

/** The company's candidates (RLS: its own offers only), optionally for one offer. */
export async function listCandidates(
  space: RecruiterSpace,
  opts: { jobId?: string; stages?: readonly Stage[] | null } = {},
): Promise<Candidate[]> {
  let query = space.db
    .from("inbound_applications")
    .select(INBOUND_FIELDS)
    .eq("company_id", space.company.id)
    .order("shared_at", { ascending: false })
    .limit(300);
  if (opts.jobId) query = query.eq("job_id", opts.jobId);
  if (opts.stages) query = query.in("status", [...opts.stages]);
  const { data } = await query;
  const rows = data ?? [];
  const jobs = await jobsById(space, [...new Set(rows.map((r) => r.job_id))]);
  return rows.map((r) => toCandidate(r, jobs.get(r.job_id))).sort(byScore);
}

/** Counts per offer and stage, for the lists and the dashboard. */
export async function candidateCounts(space: RecruiterSpace) {
  const { data } = await space.db
    .from("inbound_applications")
    .select("job_id, status, shared_at, interview_at")
    .eq("company_id", space.company.id)
    .limit(2000);
  const rows = data ?? [];
  const perJob = new Map<string, number>();
  for (const r of rows) perJob.set(r.job_id, (perJob.get(r.job_id) ?? 0) + 1);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const now = Date.now();
  const next = rows
    .filter(
      (r) =>
        r.status === "interview" &&
        r.interview_at &&
        Date.parse(r.interview_at) >= now,
    )
    .map((r) => r.interview_at as string)
    .sort()[0];
  return {
    perJob,
    total: rows.length,
    thisWeek: rows.filter((r) => Date.parse(r.shared_at) >= weekAgo).length,
    toProcess: rows.filter((r) => r.status === "new").length,
    nextInterview: next ?? null,
  };
}

/** One candidate sheet; opening it marks the application as seen by the company. */
export async function getCandidate(
  space: RecruiterSpace,
  id: string,
): Promise<{
  candidate: Candidate;
  messages: Array<{
    id: string;
    body: string;
    template: string;
    createdAt: string;
    readAt: string | null;
  }>;
} | null> {
  const { data: row } = await space.db
    .from("inbound_applications")
    .select(INBOUND_FIELDS)
    .eq("id", id)
    .eq("company_id", space.company.id)
    .maybeSingle();
  if (!row) return null;
  if (!row.seen_at) {
    const seenAt = new Date().toISOString();
    await space.db
      .from("inbound_applications")
      .update({ seen_at: seenAt })
      .eq("id", id);
    row.seen_at = seenAt;
  }
  const [jobs, { data: messages }] = await Promise.all([
    jobsById(space, [row.job_id]),
    space.db
      .from("recruiter_messages")
      .select("id, body, template, created_at, read_at")
      .eq("inbound_id", id)
      .order("created_at", { ascending: true })
      .limit(100),
  ]);
  return {
    candidate: toCandidate(row, jobs.get(row.job_id)),
    messages: (messages ?? []).map((m) => ({
      id: m.id,
      body: m.body,
      template: m.template,
      createdAt: m.created_at,
      readAt: m.read_at,
    })),
  };
}
