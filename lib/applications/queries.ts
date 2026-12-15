import type { SupabaseClient } from "@supabase/supabase-js";
import { cvProfileSchema, type CvProfile } from "@/lib/cv/schema";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  applicationDraftsSchema,
  applicationStatusSchema,
  type ApplicationDrafts,
  type ApplicationStatus,
} from "./schema";

type Db = SupabaseClient<Database>;

export async function userSession(): Promise<{
  db: Db;
  userId: string;
} | null> {
  const db = await createClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { db, userId } : null;
}

export type ApplicationJob = {
  id: string;
  title: string;
  company: string | null;
  city: string | null;
  applyUrl: string | null;
  category: string | null;
  skills: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  /** M5 · Offer published on JobRadar by a company. */
  companyId: string | null;
  applyMode: string | null;
  questions: string[];
};

export type ApplicationSummary = {
  id: string;
  status: ApplicationStatus;
  createdAt: string;
  sentAt: string | null;
  statusChangedAt: string;
  nextReminderAt: string | null;
  job: ApplicationJob | null;
  /** M5 · Sent through JobRadar: the recruiter's stage is mirrored here. */
  channel: "self" | "jobradar";
  recruiterStage: RecruiterStage | null;
  recruiterSeenAt: string | null;
  interviewAt: string | null;
  interviewPlace: string | null;
};

export type RecruiterMessage = {
  id: string;
  body: string;
  template: string;
  createdAt: string;
  readAt: string | null;
};

export type ApplicationDetail = ApplicationSummary & {
  coverLetter: string | null;
  drafts: ApplicationDrafts | null;
  cvDocumentId: string | null;
  tailoredCv: CvProfile | null;
  messages: RecruiterMessage[];
};

const JOB_FIELDS =
  "id, title, company, city, apply_url, category, skills, salary_min, salary_max, company_id, apply_mode, questions" as const;

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  city: string | null;
  apply_url: string | null;
  category: string | null;
  skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  company_id: string | null;
  apply_mode: string | null;
  questions: unknown;
};

const MIRROR_FIELDS =
  "channel, recruiter_stage, recruiter_seen_at, interview_at, interview_place" as const;

const STAGES = [
  "new",
  "shortlisted",
  "interview",
  "offer",
  "hired",
  "rejected",
] as const;
export type RecruiterStage = (typeof STAGES)[number];

function toMirror(a: {
  channel: string;
  recruiter_stage: string | null;
  recruiter_seen_at: string | null;
  interview_at: string | null;
  interview_place: string | null;
}) {
  return {
    channel:
      a.channel === "jobradar" ? ("jobradar" as const) : ("self" as const),
    recruiterStage: (STAGES as readonly string[]).includes(
      a.recruiter_stage ?? "",
    )
      ? (a.recruiter_stage as RecruiterStage)
      : null,
    recruiterSeenAt: a.recruiter_seen_at,
    interviewAt: a.interview_at,
    interviewPlace: a.interview_place,
  };
}

const toJob = (j: JobRow | null): ApplicationJob | null =>
  j
    ? {
        id: j.id,
        title: j.title,
        company: j.company,
        city: j.city,
        applyUrl: j.apply_url,
        category: j.category,
        skills: j.skills,
        salaryMin: j.salary_min,
        salaryMax: j.salary_max,
        companyId: j.company_id,
        applyMode: j.apply_mode,
        questions: Array.isArray(j.questions)
          ? j.questions.filter((q): q is string => typeof q === "string")
          : [],
      }
    : null;

/** The signed-in user's applications, most recently changed first (RLS: own rows). */
export async function listApplications(
  s: { db: Db } | null = null,
): Promise<ApplicationSummary[] | null> {
  const session = s ?? (await userSession());
  if (!session) return null;
  const { data, error } = await session.db
    .from("applications")
    .select(
      `id, status, created_at, sent_at, status_changed_at, next_reminder_at, ${MIRROR_FIELDS}, job:jobs(${JOB_FIELDS})`,
    )
    .order("status_changed_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []).map((a) => ({
    id: a.id,
    status: applicationStatusSchema.catch("prepared").parse(a.status),
    createdAt: a.created_at,
    sentAt: a.sent_at,
    statusChangedAt: a.status_changed_at,
    nextReminderAt: a.next_reminder_at,
    job: toJob(a.job as JobRow | null),
    ...toMirror(a),
  }));
}

/** One application with Radar's drafts and the tailored CV. */
export async function getApplication(
  id: string,
  s: { db: Db } | null = null,
): Promise<ApplicationDetail | null> {
  const session = s ?? (await userSession());
  if (!session) return null;
  const { data: a } = await session.db
    .from("applications")
    .select(
      `id, status, created_at, sent_at, status_changed_at, next_reminder_at, ${MIRROR_FIELDS}, cover_letter, drafts, cv_document_id, job:jobs(${JOB_FIELDS})`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!a) return null;
  let tailoredCv: CvProfile | null = null;
  if (a.cv_document_id) {
    const { data: cv } = await session.db
      .from("cv_documents")
      .select("structured")
      .eq("id", a.cv_document_id)
      .maybeSingle();
    const parsed = cvProfileSchema.safeParse(cv?.structured);
    tailoredCv = parsed.success ? parsed.data : null;
  }
  const drafts = applicationDraftsSchema.safeParse(a.drafts);
  const mirror = toMirror(a);
  const { data: messages } =
    mirror.channel === "jobradar"
      ? await session.db
          .from("recruiter_messages")
          .select("id, body, template, created_at, read_at")
          .eq("application_id", a.id)
          .order("created_at", { ascending: true })
          .limit(50)
      : { data: [] };
  return {
    id: a.id,
    status: applicationStatusSchema.catch("prepared").parse(a.status),
    createdAt: a.created_at,
    sentAt: a.sent_at,
    statusChangedAt: a.status_changed_at,
    nextReminderAt: a.next_reminder_at,
    job: toJob(a.job as JobRow | null),
    coverLetter: a.cover_letter,
    drafts: drafts.success ? drafts.data : null,
    cvDocumentId: a.cv_document_id,
    tailoredCv,
    ...mirror,
    messages: (messages ?? []).map((m) => ({
      id: m.id,
      body: m.body,
      template: m.template,
      createdAt: m.created_at,
      readAt: m.read_at,
    })),
  };
}

/** The application already prepared for an offer, if any. */
export async function applicationIdForJob(
  jobId: string,
): Promise<string | null> {
  const s = await userSession();
  if (!s) return null;
  const { data } = await s.db
    .from("applications")
    .select("id")
    .eq("job_id", jobId)
    .maybeSingle();
  return data?.id ?? null;
}
