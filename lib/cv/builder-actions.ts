"use server";

import { revalidatePath } from "next/cache";
import { userSession } from "@/lib/applications/queries";
import { isDemoSession } from "@/lib/demo/session";
import { getBilling } from "@/lib/payments/billing";
import { getImprovedCv } from "./improved";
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
): Promise<{ pages: number; style: ResolvedStyle } | null> {
  const look: CvLook | null = parseLookParam(raw);
  if (!look) return null;
  const cv = await getImprovedCv();
  if (!cv) return null;
  try {
    const { pages, style } = await renderFitted(layoutInput(cv.profile, look));
    return { pages, style };
  } catch {
    console.warn("[cv-builder] page count failed");
    return null;
  }
}
