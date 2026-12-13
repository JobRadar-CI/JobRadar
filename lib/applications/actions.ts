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
