"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withinRateLimit } from "@/lib/security/rate-limit";
import { prepareApplication, updateApplicationStatus } from "./prepare";
import { userSession } from "./queries";
import {
  applicationStatusSchema,
  applicationDraftsSchema,
  letterVariantSchema,
  type ApplicationStatus,
} from "./schema";

const id = z.uuid();

/** "Préparer ma candidature" on an offer (form action). */
export async function prepareApplicationAction(formData: FormData) {
  const jobId = id.safeParse(formData.get("jobId"));
  if (!jobId.success) redirect("/offres");
  const s = await userSession();
  if (!s) redirect(`/connexion?next=/offres/${jobId.data}`);
  if (!(await withinRateLimit(s.db, "application_prepare")))
    redirect(`/offres/${jobId.data}?erreur=trop`);
  const result = await prepareApplication(s.db, s.userId, jobId.data);
  if (!result.ok) {
    if (result.reason === "no-cv") redirect("/onboarding/cv");
    if (result.reason === "quota")
      redirect(`/offres/${jobId.data}?limite=lettres`);
    redirect(`/offres/${jobId.data}?erreur=${result.reason}`);
  }
  revalidatePath("/candidatures");
  redirect(`/candidatures/${result.applicationId}/preparer`);
}

/** "J’ai postulé, suivre la candidature" (form action): keeps the chosen letter. */
export async function markAppliedAction(formData: FormData) {
  const appId = id.safeParse(formData.get("applicationId"));
  if (!appId.success) redirect("/candidatures");
  const variant = letterVariantSchema
    .catch("standard")
    .parse(formData.get("lettre"));
  const s = await userSession();
  if (!s) redirect("/connexion?next=/candidatures");
  const { data } = await s.db
    .from("applications")
    .select("drafts")
    .eq("id", appId.data)
    .maybeSingle();
  const drafts = applicationDraftsSchema.safeParse(data?.drafts);
  const letter = drafts.success ? drafts.data.letters[variant] : undefined;
  const ok = await updateApplicationStatus(s.db, appId.data, "sent", letter);
  revalidatePath("/candidatures");
  redirect(ok ? "/candidatures?ok=envoyee" : "/candidatures?erreur=1");
}

export type StatusResult = { ok: true } | { ok: false; message: string };

/** Status menu on the applications list (optimistic on the client). */
export async function setApplicationStatusAction(
  applicationId: string,
  status: ApplicationStatus,
): Promise<StatusResult> {
  const appId = id.safeParse(applicationId);
  const next = applicationStatusSchema.safeParse(status);
  if (!appId.success || !next.success) {
    return { ok: false, message: "Candidature introuvable." };
  }
  const s = await userSession();
  if (!s) return { ok: false, message: "Ta session a expiré. Reconnecte-toi." };
  const ok = await updateApplicationStatus(s.db, appId.data, next.data);
  if (!ok) return { ok: false, message: "Ça n’a pas marché. Réessaie." };
  revalidatePath("/candidatures");
  revalidatePath("/accueil");
  return { ok: true };
}

export type ApplyState = { error: string | null };

const applySchema = z.object({
  applicationId: z.uuid(),
  lettre: letterVariantSchema.catch("standard"),
  answers: z.array(z.string().trim().max(1000)).max(3),
  consent: z.literal("on", {
    error: "Coche la case pour accepter le partage de ta candidature.",
  }),
});

const APPLY_ERRORS: Record<string, string> = {
  job_not_open: "Cette offre n’accepte plus de candidatures via JobRadar.",
  answers_invalid: "Réponds à chaque question (1 000 caractères au plus).",
  no_cv: "Il te faut d’abord un CV analysé. Dépose ton CV puis reviens.",
  candidates_only:
    "Seul un compte candidat peut postuler. En mode démo, crée ton propre compte.",
};

/** M5 · "Envoyer ma candidature" via JobRadar, after an explicit confirmation. */
export async function applyViaJobRadarAction(
  _prev: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const parsed = applySchema.safeParse({
    applicationId: formData.get("applicationId"),
    lettre: formData.get("lettre"),
    answers: formData.getAll("answer").map(String),
    consent: formData.get("consent") ?? undefined,
  });
  if (!parsed.success)
    return {
      error:
        parsed.error.issues[0]?.message ?? "Vérifie le formulaire et réessaie.",
    };
  const s = await userSession();
  if (!s) redirect("/connexion?next=/candidatures");
  if (!(await withinRateLimit(s.db, "application_jobradar")))
    return { error: "Trop d’envois en peu de temps. Réessaie dans une heure." };
  const { data: app } = await s.db
    .from("applications")
    .select("id, job_id, drafts, channel")
    .eq("id", parsed.data.applicationId)
    .maybeSingle();
  if (!app?.job_id) return { error: "Candidature introuvable." };
  if (app.channel === "jobradar")
    redirect(`/candidatures/${app.id}/preparer?ok=jobradar`);
  const drafts = applicationDraftsSchema.safeParse(app.drafts);
  const letter = drafts.success
    ? drafts.data.letters[parsed.data.lettre]
    : null;
  if (letter) {
    await s.db
      .from("applications")
      .update({ cover_letter: letter })
      .eq("id", app.id);
  }
  const { error } = await s.db.rpc("apply_via_jobradar", {
    p_job_id: app.job_id,
    p_answers: parsed.data.answers,
  });
  if (error && error.message !== "already_applied") {
    const known = Object.keys(APPLY_ERRORS).find((k) =>
      error.message.includes(k),
    );
    if (!known) console.warn(`[apply] failed code=${error.code ?? "unknown"}`);
    return {
      error: known
        ? APPLY_ERRORS[known]!
        : "L’envoi n’a pas marché. Réessaie dans un instant.",
    };
  }
  revalidatePath("/candidatures");
  revalidatePath("/accueil");
  redirect(`/candidatures/${app.id}/preparer?ok=jobradar`);
}

/** M5 · The candidate opens the recruiter's messages: they are marked read. */
export async function markMessagesReadAction(applicationId: string) {
  const appId = id.safeParse(applicationId);
  if (!appId.success) return;
  const s = await userSession();
  if (!s) return;
  await s.db
    .from("recruiter_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("application_id", appId.data)
    .is("read_at", null);
}
