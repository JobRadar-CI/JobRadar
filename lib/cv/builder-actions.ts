"use server";

import { revalidatePath } from "next/cache";
import { userSession } from "@/lib/applications/queries";
import { isDemoSession } from "@/lib/demo/session";
import { getBilling } from "@/lib/payments/billing";
import { getImprovedCv } from "./improved";
import { scoreAfter } from "./rewrite";
import { cvProfileSchema } from "./schema";
import { toJson } from "./store";
import { canUseTemplate, getCatalog } from "./templates/catalog";
import { layoutInput, parseLookParam, type CvLook } from "./templates/input";
import { renderFitted } from "./templates/pdf";
import type { ResolvedStyle } from "./templates/style";

export type SaveLookResult =
  | { status: "saved" }
  | { status: "demo" }
  | { status: "locked" }
  | { status: "error"; message: string };

/**
 * Saves the look of the improved CV (template, style, section order, hidden sections).
 * Content is never touched. Pass templates are checked against the database.
 */
export async function saveLookAction(raw: string): Promise<SaveLookResult> {
  const look = parseLookParam(raw);
  if (!look) return { status: "error", message: "Réglage invalide." };
  const session = await userSession();
  if (!session)
    return { status: "error", message: "Reconnecte-toi pour enregistrer." };
  if (await isDemoSession()) return { status: "demo" };
  const { db, userId } = session;

  if (look.template) {
    const [catalog, billing] = await Promise.all([
      getCatalog(db),
      getBilling(db, userId),
    ]);
    const entry = catalog.find((t) => t.slug === look.template);
    if (!entry) return { status: "error", message: "Modèle inconnu." };
    if (!canUseTemplate(entry, billing.plan)) return { status: "locked" };
  }
  const cv = await getImprovedCv();
  if (!cv) return { status: "error", message: "Aucun CV à mettre en forme." };

  const { error } = await db
    .from("cv_documents")
    .update({
      ...(look.template ? { template: look.template } : {}),
      style: toJson(look.style ?? {}),
      section_order: look.sectionOrder ? [...look.sectionOrder] : null,
      hidden_sections: [...(look.hiddenSections ?? [])],
      // The stored PDF no longer matches: it is rebuilt at the next download.
      pdf_path: null,
    })
    .eq("id", cv.id);
  if (error) {
    console.warn(`[cv-builder] save failed: ${error.code}`);
    return { status: "error", message: "Enregistrement impossible. Réessaie." };
  }
  revalidatePath("/profil/cv");
  return { status: "saved" };
}

/**
 * Number of PDF pages with this look; with « Tenir sur une page », the tightened style
 * that fits (the preview then shows it).
 */
export async function pageCountAction(
  raw: string,
  content?: string,
): Promise<{ pages: number; style: ResolvedStyle } | null> {
  const look: CvLook | null = parseLookParam(raw);
  if (!look) return null;
  const cv = await getImprovedCv();
  if (!cv) return null;
  // Content being edited (not saved yet, or demo account): counted as shown.
  let profile = cv.profile;
  if (content && content.length <= 100_000) {
    try {
      const typed = cvProfileSchema.safeParse(JSON.parse(content));
      if (typed.success) profile = typed.data;
    } catch {
      // keep the saved content
    }
  }
  try {
    const { pages, style } = await renderFitted(layoutInput(profile, look));
    return { pages, style };
  } catch {
    console.warn("[cv-builder] page count failed");
    return null;
  }
}

export type SaveContentResult =
  | { status: "saved"; score: number }
  | { status: "demo" }
  | { status: "error"; message: string };

/**
 * Saves the content typed by the user in the CV builder. Only what the user wrote is
 * stored; Radar no longer rewrites this CV afterwards (user_edited).
 */
export async function saveContentAction(
  raw: string,
): Promise<SaveContentResult> {
  if (raw.length > 100_000)
    return { status: "error", message: "CV trop long." };
  let parsed: ReturnType<typeof cvProfileSchema.safeParse>;
  try {
    parsed = cvProfileSchema.safeParse(JSON.parse(raw));
  } catch {
    return { status: "error", message: "Contenu invalide." };
  }
  if (!parsed.success)
    return {
      status: "error",
      message: "Un champ est trop long. Raccourcis-le.",
    };
  const session = await userSession();
  if (!session)
    return { status: "error", message: "Reconnecte-toi pour enregistrer." };
  if (await isDemoSession()) return { status: "demo" };
  const cv = await getImprovedCv();
  if (!cv) return { status: "error", message: "Aucun CV à modifier." };
  const score = scoreAfter(parsed.data);
  const { error } = await session.db
    .from("cv_documents")
    .update({
      structured: toJson(parsed.data),
      score,
      user_edited: true,
      pdf_path: null,
    })
    .eq("id", cv.id)
    .eq("kind", "improved");
  if (error) {
    console.warn(`[cv-builder] content not saved: ${error.code}`);
    return { status: "error", message: "Enregistrement impossible. Réessaie." };
  }
  revalidatePath("/profil/cv");
  return { status: "saved", score };
}
