"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getEmbedder, toPgVector } from "@/lib/jobs/embed";
import { getJobEnricher } from "@/lib/jobs/enrich";
import { fingerprint } from "@/lib/jobs/normalize";
import { embeddingText } from "@/lib/jobs/pipeline";
import { manualSource } from "@/lib/jobs/sources/manual";
import type { Json } from "@/lib/supabase/database.types";
import { requireAdmin, requireStaff } from "./guard";

const id = z.uuid();

async function audit(
  db: Awaited<ReturnType<typeof requireAdmin>>["db"],
  action: string,
  target: string,
  meta: Record<string, Json> = {},
) {
  const { error } = await db.rpc("log_admin_action", {
    p_action: action,
    p_target: target,
    p_meta: meta,
  });
  if (error)
    console.warn(`[admin] audit failed code=${error.code ?? "unknown"}`);
}

/** An offer flagged as suspicious is checked and found fine. */
export async function markJobSafeAction(formData: FormData) {
  const jobId = id.safeParse(formData.get("jobId"));
  if (!jobId.success) redirect("/admin/offres?erreur=1");
  const s = await requireStaff("jobs");
  const { error } = await s.db
    .from("jobs")
    .update({ is_suspicious: false, trust_score: 80 })
    .eq("id", jobId.data);
  if (!error) await audit(s.db, "job.marked_safe", jobId.data);
  revalidatePath("/admin/offres");
  redirect(`/admin/offres?ok=${error ? "0" : "sure"}`);
}

/** Takes an offer out of the catalogue now (it expires). Reversible by the pipeline. */
export async function hideJobAction(formData: FormData) {
  const jobId = id.safeParse(formData.get("jobId"));
  if (!jobId.success) redirect("/admin/offres?erreur=1");
  const s = await requireStaff("jobs");
  const { error } = await s.db
    .from("jobs")
    .update({ expires_at: new Date().toISOString() })
    .eq("id", jobId.data);
  if (!error) await audit(s.db, "job.hidden", jobId.data);
  revalidatePath("/admin/offres");
  redirect(`/admin/offres?ok=${error ? "0" : "retiree"}`);
}

/** Pauses or restarts a job source. */
export async function setSourceStatusAction(formData: FormData) {
  const sourceId = id.safeParse(formData.get("sourceId"));
  const status = z.enum(["active", "paused"]).safeParse(formData.get("status"));
  if (!sourceId.success || !status.success) redirect("/admin?erreur=1");
  const s = await requireAdmin();
  const { error } = await s.db
    .from("job_sources")
    .update({ status: status.data })
    .eq("id", sourceId.data);
  if (!error) await audit(s.db, `source.${status.data}`, sourceId.data);
  revalidatePath("/admin");
  redirect("/admin");
}

const optionalInt = z.preprocess(
  (v) =>
    v === "" || v === null ? undefined : Number(String(v).replace(/\s/g, "")),
  z.number().int().min(0).max(20_000_000).optional(),
);
const formSchema = z.object({
  title: z.string(),
  company: z.string(),
  city: z.string().optional(),
  contract: z.string().optional(),
  salaryMin: optionalInt,
  salaryMax: optionalInt,
  description: z.string(),
  applyUrl: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().optional(),
  ),
});

export type ManualJobState = { status: "idle" | "error"; message?: string };

/**
 * Publishes an offer typed by an admin (CLAUDE.md §10, manual source): same cleaning,
 * scam check and embedding as collected offers.
 */
export async function createManualJobAction(
  _prev: ManualJobState,
  formData: FormData,
): Promise<ManualJobState> {
  const s = await requireAdmin();
  const form = formSchema.safeParse(Object.fromEntries(formData));
  if (!form.success)
    return { status: "error", message: "Vérifie les montants du salaire." };
  const now = new Date();
  const job = manualSource.normalize(
    { ...form.data, id: `manual-${randomUUID()}` },
    now,
  );
  if (!job) {
    return {
      status: "error",
      message:
        "Il manque une information : titre, entreprise et une description d’au moins 20 caractères. Le lien doit commencer par https://.",
    };
  }

  const { data: source, error: sourceError } = await s.db
    .from("job_sources")
    .upsert({ name: "manual", kind: "manual" }, { onConflict: "name" })
    .select("id")
    .single();
  if (sourceError || !source)
    return {
      status: "error",
      message: "La source « manual » est introuvable.",
    };

  const enrichment = await getJobEnricher().enrich(job);
  const [vector] = await getEmbedder().embed([
    embeddingText(job, enrichment.skills),
  ]);
  const { data: saved, error } = await s.db
    .from("jobs")
    .insert({
      source_id: source.id,
      external_id: job.externalId,
      title: job.title,
      company: job.company,
      city: job.city,
      country: job.country,
      contract_type: job.contractType,
      salary_min: job.salaryMin,
      salary_max: job.salaryMax,
      currency: job.currency,
      description: job.description,
      skills: enrichment.skills,
      apply_url: job.applyUrl,
      published_at: job.publishedAt.toISOString(),
      expires_at: job.expiresAt.toISOString(),
      trust_score: enrichment.trustScore,
      is_suspicious: enrichment.isSuspicious,
      category: enrichment.category,
      experience_level: enrichment.experienceLevel,
      scam_signals: enrichment.scamSignals,
      fingerprint: fingerprint(job),
      enriched_at: now.toISOString(),
      embedding: toPgVector(vector!),
    })
    .select("id")
    .single();
  if (error || !saved)
    return { status: "error", message: "L’offre n’a pas pu être enregistrée." };
  await audit(s.db, "job.created_manual", saved.id, {
    suspicious: enrichment.isSuspicious,
  });
  revalidatePath("/admin/offres");
  redirect(
    `/admin/offres?ok=${enrichment.isSuspicious ? "creee-suspecte" : "creee"}`,
  );
}

const companyDecision = z.object({
  companyId: z.uuid(),
  status: z.enum(["verified", "rejected", "pending"]),
  reason: z.string().trim().max(500).optional(),
});

/** M4 · An admin verifies or rejects a company (audit logged by the database). */
export async function setCompanyStatusAction(formData: FormData) {
  const parsed = companyDecision.safeParse({
    companyId: formData.get("companyId"),
    status: formData.get("status"),
    reason: formData.get("reason") ?? undefined,
  });
  if (!parsed.success) redirect("/admin/entreprises?ok=0");
  if (
    parsed.data.status === "rejected" &&
    (parsed.data.reason ?? "").length < 3
  )
    redirect("/admin/entreprises?ok=motif");
  const s = await requireStaff("companies");
  const { error } = await s.db.rpc("admin_set_company_status", {
    p_company_id: parsed.data.companyId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason ?? "",
  });
  revalidatePath("/admin/entreprises");
  redirect(`/admin/entreprises?ok=${error ? "0" : parsed.data.status}`);
}

const jobDecision = z.object({
  jobId: z.uuid(),
  status: z.enum(["published", "rejected"]),
  reason: z.string().trim().max(500).optional(),
});

/** M5 · An admin publishes or rejects a recruiter offer (audit logged by the database). */
export async function setRecruiterJobStatusAction(formData: FormData) {
  const parsed = jobDecision.safeParse({
    jobId: formData.get("jobId"),
    status: formData.get("status"),
    reason: formData.get("reason") ?? undefined,
  });
  if (!parsed.success) redirect("/admin/offres?ok=0");
  if (
    parsed.data.status === "rejected" &&
    (parsed.data.reason ?? "").length < 3
  )
    redirect("/admin/offres?ok=motif");
  const s = await requireStaff("jobs");
  const { error } = await s.db.rpc("admin_set_job_status", {
    p_job_id: parsed.data.jobId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason ?? "",
  });
  revalidatePath("/admin/offres");
  const code =
    error?.message === "company_not_verified"
      ? "non-verifiee"
      : error?.message === "job_fees"
        ? "frais"
        : error
          ? "0"
          : parsed.data.status === "published"
            ? "publiee"
            : "refusee";
  redirect(`/admin/offres?ok=${code}`);
}

/** M5 · Turns direct publication for verified companies on or off. */
export async function setAutoPublishAction(formData: FormData) {
  const on = formData.get("on") === "true";
  const s = await requireAdmin();
  const { error } = await s.db
    .from("app_settings")
    .update({ value: on })
    .eq("key", "recruiter_auto_publish");
  if (!error)
    await audit(s.db, "settings.auto_publish", "recruiter_auto_publish", {
      on,
    });
  revalidatePath("/admin/offres");
  redirect(`/admin/offres?ok=${error ? "0" : on ? "auto-on" : "auto-off"}`);
}
