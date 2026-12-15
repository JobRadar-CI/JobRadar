import type { RecruiterSpace } from "./queries";

/** M5 · A company's offers, as its recruiters see them. */

export const RECRUITER_JOB_FIELDS =
  "id, title, city, contract_type, work_mode, salary_min, salary_max, description, missions, requirements, skills, apply_mode, apply_email, apply_url, questions, status, rejection_reason, views_count, published_at, submitted_at, expires_at, created_at, updated_at" as const;

export type RecruiterJob = {
  id: string;
  title: string;
  city: string | null;
  contractType: string | null;
  workMode: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string | null;
  missions: string | null;
  requirements: string | null;
  skills: string[];
  applyMode: string | null;
  applyEmail: string | null;
  applyUrl: string | null;
  questions: string[];
  status: string;
  rejectionReason: string | null;
  views: number;
  publishedAt: string | null;
  submittedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  /** Published but past its deadline. */
  expired: boolean;
};

type Row = {
  id: string;
  title: string;
  city: string | null;
  contract_type: string | null;
  work_mode: string | null;
  salary_min: number | null;
  salary_max: number | null;
  description: string | null;
  missions: string | null;
  requirements: string | null;
  skills: string[];
  apply_mode: string | null;
  apply_email: string | null;
  apply_url: string | null;
  questions: unknown;
  status: string;
  rejection_reason: string | null;
  views_count: number;
  published_at: string | null;
  submitted_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export function toRecruiterJob(r: Row, now = Date.now()): RecruiterJob {
  return {
    id: r.id,
    title: r.title,
    city: r.city,
    contractType: r.contract_type,
    workMode: r.work_mode,
    salaryMin: r.salary_min,
    salaryMax: r.salary_max,
    description: r.description,
    missions: r.missions,
    requirements: r.requirements,
    skills: r.skills ?? [],
    applyMode: r.apply_mode,
    applyEmail: r.apply_email,
    applyUrl: r.apply_url,
    questions: Array.isArray(r.questions)
      ? r.questions.filter((q): q is string => typeof q === "string")
      : [],
    status: r.status,
    rejectionReason: r.rejection_reason,
    views: r.views_count,
    publishedAt: r.published_at,
    submittedAt: r.submitted_at,
    expiresAt: r.expires_at,
    createdAt: r.created_at,
    expired:
      r.status === "published" &&
      !!r.expires_at &&
      Date.parse(r.expires_at) < now,
  };
}

export async function listCompanyJobs(
  space: RecruiterSpace,
): Promise<RecruiterJob[]> {
  const { data, error } = await space.db
    .from("jobs")
    .select(RECRUITER_JOB_FIELDS)
    .eq("company_id", space.company.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`company jobs: ${error.code ?? "unknown"}`);
  return (data ?? []).map((r) => toRecruiterJob(r));
}

export async function getCompanyJob(
  space: RecruiterSpace,
  id: string,
): Promise<RecruiterJob | null> {
  const { data } = await space.db
    .from("jobs")
    .select(RECRUITER_JOB_FIELDS)
    .eq("company_id", space.company.id)
    .eq("id", id)
    .maybeSingle();
  return data ? toRecruiterJob(data) : null;
}

/** Published offers of a verified company, for its public page (visitors included). */
export async function listPublicCompanyJobs(
  db: RecruiterSpace["db"],
  companyId: string,
): Promise<
  {
    id: string;
    title: string;
    city: string | null;
    contractType: string | null;
    publishedAt: string | null;
  }[]
> {
  const { data } = await db
    .from("jobs")
    .select("id, title, city, contract_type, published_at")
    .eq("company_id", companyId)
    .eq("status", "published")
    .gt("expires_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((j) => ({
    id: j.id,
    title: j.title,
    city: j.city,
    contractType: j.contract_type,
    publishedAt: j.published_at,
  }));
}
