import type { SupabaseClient } from "@supabase/supabase-js";
import { getImprovedCv } from "@/lib/cv/improved";
import { scoreAfter } from "@/lib/cv/rewrite";
import { toJson } from "@/lib/cv/store";
import type { Database } from "@/lib/supabase/database.types";
import { checkQuota } from "@/lib/payments/billing";
import { reminderFor } from "./display";
import type { ApplicationStatus } from "./schema";
import { tailorCv, writeDrafts } from "./writer";

type Db = SupabaseClient<Database>;

export type PrepareResult =
  | { ok: true; applicationId: string }
  | { ok: false; reason: "no-cv" | "job" | "suspicious" | "quota" | "error" };

/**
 * Prepares (or refreshes) the application to one offer: tailored CV, letters,
 * messages and advice. Runs with the user's session, so RLS limits it to their data.
 * The user still applies themselves: nothing is sent.
 */
export async function prepareApplication(
  db: Db,
  userId: string,
  jobId: string,
): Promise<PrepareResult> {
  const { data: job } = await db
    .from("jobs")
    .select("id, title, company, city, skills, is_suspicious, expires_at")
    .eq("id", jobId)
    .maybeSingle();
  if (!job) return { ok: false, reason: "job" };
  if (job.is_suspicious) return { ok: false, reason: "suspicious" };

  const cv = await getImprovedCv();
  if (!cv) return { ok: false, reason: "no-cv" };

  const { data: existing } = await db
    .from("applications")
    .select("id")
    .eq("job_id", job.id)
    .maybeSingle();
  // A new application uses one letter of the month (free plan: 3). Preparing the
  // same offer again is free.
  if (!existing) {
    const quota = await checkQuota(db, "cover_letters");
    if (!quota.allowed) return { ok: false, reason: "quota" };
  }

  const draftJob = {
    title: job.title,
    company: job.company,
    city: job.city,
    skills: job.skills,
  };
  const { profile } = tailorCv(cv.profile, draftJob);
  const drafts = writeDrafts(cv.profile, draftJob);

  // One tailored CV per offer: update it if it exists.
  const { data: existingCv } = await db
    .from("cv_documents")
    .select("id")
    .eq("kind", "tailored")
    .eq("job_id", job.id)
    .maybeSingle();
  const cvRow = {
    structured: toJson(profile),
    title: [job.title, job.company].filter(Boolean).join(" · ").slice(0, 160),
    score: scoreAfter(profile),
    template: cv.template,
    pdf_path: null,
  };
  const savedCv = existingCv
    ? await db
        .from("cv_documents")
        .update(cvRow)
        .eq("id", existingCv.id)
        .select("id")
        .single()
    : await db
        .from("cv_documents")
        .insert({ ...cvRow, user_id: userId, kind: "tailored", job_id: job.id })
        .select("id")
        .single();
  if (savedCv.error || !savedCv.data) return { ok: false, reason: "error" };

  const appRow = {
    cv_document_id: savedCv.data.id,
    cover_letter: drafts.letters.standard,
    drafts: toJson(drafts),
  };
  const saved = existing
    ? await db
        .from("applications")
        .update(appRow)
        .eq("id", existing.id)
        .select("id")
        .single()
    : await db
        .from("applications")
        .insert({
          ...appRow,
          user_id: userId,
          job_id: job.id,
          status: "prepared",
        })
        .select("id")
        .single();
  if (saved.error || !saved.data) return { ok: false, reason: "error" };
  console.info(`[applications] prepared ${existing ? "again" : "new"}`);
  return { ok: true, applicationId: saved.data.id };
}

/** Changes the status and the follow-up reminder of one of the user's applications. */
export async function updateApplicationStatus(
  db: Db,
  applicationId: string,
  status: ApplicationStatus,
  coverLetter?: string,
  now = new Date(),
): Promise<boolean> {
  const { data, error } = await db
    .from("applications")
    .update({
      status,
      next_reminder_at: reminderFor(status, now),
      ...(status === "sent" ? { sent_at: now.toISOString() } : {}),
      ...(coverLetter ? { cover_letter: coverLetter } : {}),
    })
    .eq("id", applicationId)
    .select("id");
  return !error && (data?.length ?? 0) === 1;
}
