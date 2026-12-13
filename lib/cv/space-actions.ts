"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { isDemoSession } from "@/lib/demo/session";
import { getBilling } from "@/lib/payments/billing";
import { getImprovedCv } from "./improved";
import { isCvTemplate, isPremiumTemplate } from "./pdf/format";
import { newShareToken, shareExpiry } from "./space";

async function signedIn(next: string) {
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return s;
}

/** Template of the improved CV; premium templates need a running pass. */
export async function chooseTemplateAction(form: FormData): Promise<void> {
  const { db, userId } = await signedIn("/profil/cv/modeles");
  const template = form.get("template");
  if (!isCvTemplate(template)) redirect("/profil/cv/modeles?erreur=modele");
  if (await isDemoSession()) redirect("/profil/cv/modeles?erreur=demo");
  if (isPremiumTemplate(template)) {
    const billing = await getBilling(db, userId);
    if (billing.plan === "free")
      redirect("/profil/abonnement?depuis=%2Fprofil%2Fcv%2Fmodeles#choisir");
  }
  const cv = await getImprovedCv();
  if (!cv) redirect("/onboarding/cv");
  const { error } = await db
    .from("cv_documents")
    .update({ template, pdf_path: null })
    .eq("id", cv.id);
  if (error) redirect("/profil/cv/modeles?erreur=enregistrement");
  redirect("/profil/cv?ok=modele");
}

/** A 7-day read-only link to the improved CV; contact details hidden by default. */
export async function createShareLinkAction(form: FormData): Promise<void> {
  const { db } = await signedIn("/profil/cv/partage");
  if (await isDemoSession()) redirect("/profil/cv/partage?erreur=demo");
  const cv = await getImprovedCv();
  if (!cv) redirect("/onboarding/cv");
  const { error } = await db
    .from("cv_documents")
    .update({
      share_token: newShareToken(),
      share_expires_at: shareExpiry().toISOString(),
      share_hide_contact: form.get("showContact") !== "on",
    })
    .eq("id", cv.id);
  if (error) redirect("/profil/cv/partage?erreur=enregistrement");
  redirect("/profil/cv/partage?ok=cree");
}

export async function revokeShareLinkAction(): Promise<void> {
  const { db } = await signedIn("/profil/cv/partage");
  if (await isDemoSession()) redirect("/profil/cv/partage?erreur=demo");
  const cv = await getImprovedCv();
  if (!cv) redirect("/onboarding/cv");
  await db
    .from("cv_documents")
    .update({ share_token: null, share_expires_at: null })
    .eq("id", cv.id);
  redirect("/profil/cv/partage?ok=revoque");
}

/** Deletes one CV tailored to an offer (and its PDF). The application keeps its letter. */
export async function deleteTailoredCvAction(form: FormData): Promise<void> {
  const { db } = await signedIn("/profil/cv");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/profil/cv?erreur=version");
  if (await isDemoSession()) redirect("/profil/cv?erreur=demo");
  // RLS: only the user's own document is visible and deletable.
  const { data } = await db
    .from("cv_documents")
    .select("pdf_path")
    .eq("id", id.data)
    .eq("kind", "tailored")
    .maybeSingle();
  if (!data) redirect("/profil/cv?erreur=version");
  const { error } = await db
    .from("cv_documents")
    .delete()
    .eq("id", id.data)
    .eq("kind", "tailored");
  if (error) redirect("/profil/cv?erreur=version");
  if (data.pdf_path) await db.storage.from("cv").remove([data.pdf_path]);
  redirect("/profil/cv?ok=supprime");
}
