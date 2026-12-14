import { checkQuota } from "@/lib/payments/billing";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { CvLook } from "./templates/input";
import {
  cvChangeSchema,
  rewriteCv,
  scoreAfter,
  type CvChange,
} from "./rewrite";
import {
  cvAnalysisSchema,
  cvProfileSchema,
  emptyCvProfile,
  type CvAnswers,
  type CvProfile,
} from "./schema";
import { toJson } from "./store";

export type ImprovedCv = {
  id: string;
  originalId: string;
  profile: CvProfile;
  changes: CvChange[];
  scoreBefore: number | null;
  scoreAfter: number;
  userEdited: boolean;
  template: string;
  /** Look chosen in the CV builder (template, style, sections). */
  look: CvLook;
  pdfPath: string | null;
};

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;

const changesSchema = z.array(cvChangeSchema);

/**
 * The signed-in user's improved CV, (re)built from their latest original CV and answers.
 * It is rebuilt on each visit so new answers show up, unless the user edited it by hand.
 * Reads and writes go through the user's session (RLS).
 */
export async function getImprovedCv(): Promise<ImprovedCv | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;

  const { data: original } = await supabase
    .from("cv_documents")
    .select("id, structured, analysis, answers, score")
    .eq("kind", "original")
    .not("analysis", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!original) return null;
  const analysis = cvAnalysisSchema.safeParse(original.analysis);
  if (!analysis.success) return null;
  const source = cvProfileSchema.safeParse(original.structured);

  const existing = await readImproved(supabase, original.id);
  const scoreBefore =
    analysis.data.source === "none" ? null : analysis.data.score;
  if (existing?.userEdited) return { ...existing, scoreBefore };

  const { data: account } = await supabase
    .from("profiles")
    .select("full_name, city, phone")
    .eq("user_id", userId)
    .maybeSingle();
  const email =
    typeof claims.claims.email === "string" ? claims.claims.email : null;

  const { profile, changes } = rewriteCv({
    original: source.success ? source.data : emptyCvProfile(),
    analysis: analysis.data,
    answers: (original.answers ?? {}) as CvAnswers,
    account: {
      fullName: account?.full_name ?? null,
      city: account?.city ?? null,
      phone: account?.phone ?? null,
      email,
    },
  });
  const score = scoreAfter(profile);

  const unchanged =
    existing &&
    JSON.stringify(existing.profile) === JSON.stringify(profile) &&
    JSON.stringify(existing.changes) === JSON.stringify(changes);
  if (existing && unchanged) return { ...existing, scoreBefore };

  const { data: saved, error } = await supabase
    .from("cv_documents")
    .upsert(
      {
        user_id: userId,
        kind: "improved",
        based_on: original.id,
        structured: toJson(profile),
        changes: toJson(changes),
        score,
        // The old PDF no longer matches the content: it will be regenerated.
        pdf_path: null,
      },
      { onConflict: "based_on" },
    )
    .select("id, template, style, section_order, hidden_sections")
    .single();
  if (error || !saved) return null;
  // A new improved CV counts against the plan (free: 1 in total, checked at upload).
  if (!existing) await checkQuota(supabase, "cv_generations");

  return {
    id: saved.id,
    originalId: original.id,
    profile,
    changes,
    scoreBefore,
    scoreAfter: score,
    userEdited: false,
    template: saved.template ?? "clair",
    look: lookOf(saved),
    pdfPath: null,
  };
}

async function readImproved(supabase: Db, originalId: string) {
  const { data } = await supabase
    .from("cv_documents")
    .select(
      "id, structured, changes, score, user_edited, template, pdf_path, style, section_order, hidden_sections",
    )
    .eq("based_on", originalId)
    .maybeSingle();
  if (!data) return null;
  const profile = cvProfileSchema.safeParse(data.structured);
  const changes = changesSchema.safeParse(data.changes ?? []);
  if (!profile.success || !changes.success) return null;
  return {
    id: data.id,
    originalId,
    profile: profile.data,
    changes: changes.data,
    scoreAfter: data.score ?? scoreAfter(profile.data),
    userEdited: data.user_edited,
    template: data.template ?? "clair",
    look: lookOf(data),
    pdfPath: data.pdf_path,
  };
}

/** The look columns of a cv_documents row. */
export function lookOf(row: {
  template: string | null;
  style: unknown;
  section_order: string[] | null;
  hidden_sections: string[] | null;
}): CvLook {
  return {
    template: row.template,
    style: row.style,
    sectionOrder: row.section_order,
    hiddenSections: row.hidden_sections,
  };
}
