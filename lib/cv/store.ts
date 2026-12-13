import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { cvAnalysisSchema, type CvAnalysis, type CvAnswers } from "./schema";

export type CvRecord = {
  id: string;
  analysis: CvAnalysis;
  answers: CvAnswers;
  sourcePath: string | null;
};

/** The signed-in user's latest analysed CV, read with their session (RLS). */
export async function getLatestCv(): Promise<CvRecord | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("cv_documents")
    .select("id, analysis, answers, source_path")
    .eq("kind", "original")
    .not("analysis", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const analysis = cvAnalysisSchema.safeParse(data.analysis);
  if (!analysis.success) return null;
  return {
    id: data.id,
    analysis: analysis.data,
    answers: (data.answers ?? {}) as CvAnswers,
    sourcePath: data.source_path,
  };
}

export const toJson = (value: object) => value as NonNullable<Json>;
