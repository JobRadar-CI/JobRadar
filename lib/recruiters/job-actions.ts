"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getEmbedder, toPgVector } from "@/lib/jobs/embed";
import { getJobEnricher } from "@/lib/jobs/enrich";
import { fingerprint } from "@/lib/jobs/normalize";
import { embeddingText } from "@/lib/jobs/pipeline";
import { withinRateLimit } from "@/lib/security/rate-limit";
import {
  jobErrorMessage,
  jobText,
  parseJobForm,
  type JobStep,
} from "./jobs-schema";
import { getRecruiterSpace } from "./queries";

export type JobFormState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      field?: string;
      step?: JobStep | "apercu";
    };

const RECRUITER_SOURCE = "Offres des recruteurs";

/** Creates or updates an offer, then submits it when asked (M5). */
export async function saveJob(
  _prev: JobFormState,
  form: FormData,
): Promise<JobFormState> {
  const raw = Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string"),
  );
  const parsed = parseJobForm(raw);
  if (!parsed.ok)
    return {
      status: "error",
      message: parsed.error.message,
      field: String(parsed.error.path[0] ?? ""),
      step: parsed.step,
    };
  const intent = raw.intent === "submit" ? "submit" : "draft";
  const jobId = z.uuid().safeParse(raw.jobId);
  const space = await getRecruiterSpace();
  if (!space)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  if (space.isDemo)
    return {
      status: "error",
      message: "Le compte de démonstration ne publie pas d’offre.",
    };
  if (!(await withinRateLimit(space.db, "recruiter_job")))
    return {
      status: "error",
      message: "Beaucoup d’enregistrements d’un coup. Patiente un peu.",
    };

  const v = parsed.data;
  const text = jobText(v);
  const now = new Date();
  const enrichment = await getJobEnricher().enrich({
    externalId: "preview",
    title: v.title,
    company: space.company.name,
    city: v.city,
    country: "CI",
    contractType: v.contractType,
    salaryMin: v.salaryMin,
    salaryMax: v.salaryMax,
    currency: "XOF",
    description: text,
    skills: v.skills,
    applyUrl: v.applyUrl,
    publishedAt: now,
    expiresAt: v.deadline,
  });
  const skills = [...new Set([...v.skills, ...enrichment.skills])].slice(0, 40);
  const [vector] = await getEmbedder().embed([
    embeddingText(
      {
        title: v.title,
        description: text,
        city: v.city,
        contractType: v.contractType,
      },
      skills,
    ),
  ]);
  const fields = {
    title: v.title,
    city: v.city,
    contract_type: v.contractType,
    work_mode: v.workMode,
    salary_min: v.salaryMin,
    salary_max: v.salaryMax,
    description: v.description,
    missions: v.missions,
    requirements: v.requirements,
    skills,
    apply_mode: v.applyMode,
    apply_email: v.applyEmail,
    apply_url: v.applyUrl,
    questions: v.questions,
    expires_at: v.deadline.toISOString(),
    category: enrichment.category,
    experience_level: enrichment.experienceLevel,
    fingerprint: fingerprint({
      title: v.title,
      company: space.company.name,
      city: v.city,
    }),
    enriched_at: now.toISOString(),
    embedding: toPgVector(vector!),
  };

  let id: string;
  if (jobId.success) {
    const { data, error } = await space.db
      .from("jobs")
      .update(fields)
      .eq("id", jobId.data)
      .eq("company_id", space.company.id)
      .select("id")
      .maybeSingle();
    if (error || !data)
      return { status: "error", message: jobErrorMessage(error?.message) };
    id = data.id;
  } else {
    const { data: source } = await space.db
      .from("job_sources")
      .select("id")
      .eq("name", RECRUITER_SOURCE)
      .eq("kind", "recruiter")
      .maybeSingle();
    if (!source)
      return { status: "error", message: "Ça n’a pas marché. Réessaie." };
    const { data, error } = await space.db
      .from("jobs")
      .insert({
        ...fields,
        source_id: source.id,
        external_id: "pending",
        company_id: space.company.id,
      })
      .select("id")
      .single();
    if (error || !data)
      return { status: "error", message: jobErrorMessage(error?.message) };
    id = data.id;
  }

  let ok = "brouillon";
  if (intent === "submit") {
    const { data: status, error } = await space.db.rpc("submit_job", {
      p_job_id: id,
    });
    if (error) {
      revalidatePath("/recrutement/offres");
      return {
        status: "error",
        message: `${jobErrorMessage(error.message)} Ton brouillon est enregistré.`,
        step: "apercu",
      };
    }
    ok = status === "published" ? "publiee" : "soumise";
  }
  revalidatePath("/recrutement", "layout");
  redirect(`/recrutement/offres/${id}?ok=${ok}`);
}

const actionSchema = z.object({
  jobId: z.uuid(),
  action: z.enum([
    "close",
    "extend",
    "withdraw",
    "submit",
    "duplicate",
    "delete",
  ]),
});

/** Close, extend, withdraw, submit, duplicate or delete an offer. */
export async function jobAction(form: FormData) {
  const parsed = actionSchema.safeParse({
    jobId: form.get("jobId"),
    action: form.get("action"),
  });
  if (!parsed.success) redirect("/recrutement/offres?ok=0");
  const { jobId, action } = parsed.data;
  const space = await getRecruiterSpace();
  if (!space) redirect("/connexion?next=/recrutement/offres");
  const back = `/recrutement/offres/${jobId}`;
  let target = back;
  let ok = "0";

  if (action === "submit") {
    const { data, error } = await space.db.rpc("submit_job", {
      p_job_id: jobId,
    });
    ok = error
      ? error.message === "job_fees"
        ? "frais"
        : "0"
      : data === "published"
        ? "publiee"
        : "soumise";
  } else if (
    action === "close" ||
    action === "extend" ||
    action === "withdraw"
  ) {
    const { error } = await space.db.rpc("recruiter_job_action", {
      p_job_id: jobId,
      p_action: action,
      p_days: 15,
    });
    ok = error
      ? "0"
      : action === "close"
        ? "cloturee"
        : action === "extend"
          ? "prolongee"
          : "retiree";
  } else if (action === "delete") {
    const { error, count } = await space.db
      .from("jobs")
      .delete({ count: "exact" })
      .eq("id", jobId)
      .eq("company_id", space.company.id);
    ok = error || !count ? "0" : "supprimee";
    target = "/recrutement/offres";
  } else {
    const { data: job } = await space.db
      .from("jobs")
      .select(
        "title, city, contract_type, work_mode, salary_min, salary_max, description, missions, requirements, skills, apply_mode, apply_email, apply_url, questions, category, experience_level, embedding, fingerprint, source_id",
      )
      .eq("id", jobId)
      .eq("company_id", space.company.id)
      .maybeSingle();
    if (job) {
      const { data: copy } = await space.db
        .from("jobs")
        .insert({
          ...job,
          title: job.title.startsWith("Copie de ")
            ? job.title
            : `Copie de ${job.title}`.slice(0, 120),
          external_id: "pending",
          company_id: space.company.id,
          expires_at: new Date(Date.now() + 30 * 86_400_000).toISOString(),
        })
        .select("id")
        .single();
      if (copy) {
        target = `/recrutement/offres/${copy.id}/modifier`;
        ok = "copie";
      }
    }
  }
  revalidatePath("/recrutement", "layout");
  redirect(`${target}?ok=${ok}`);
}
