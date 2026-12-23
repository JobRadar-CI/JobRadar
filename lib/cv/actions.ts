"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { analysisWithoutCv } from "./analyze";
import { answersSchema, cvAnalysisSchema, emptyCvProfile } from "./schema";
import { toJson } from "./store";

/** "Pas de CV ?": starts a CV from Radar's 8 questions. */
export async function startWithoutCv() {
  await createBlankCv();
  redirect("/onboarding/questions");
}

/** Without a file: an empty CV, filled in field by field in the builder. */
export async function startFromForm() {
  await createBlankCv();
  redirect("/cv/editer?onglet=contenu");
}

async function createBlankCv() {
  const supabase = await createClient();
  if (!supabase) redirect("/connexion");
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/connexion?next=/onboarding/cv");
  const { error } = await supabase.from("cv_documents").insert({
    user_id: userId,
    kind: "original",
    structured: toJson(emptyCvProfile()),
    analysis: toJson(analysisWithoutCv()),
    analyzed_at: new Date().toISOString(),
  });
  if (error) redirect("/onboarding/cv?erreur=1");
}

const answerInput = z.object({
  cvId: z.uuid(),
  questionId: z.string().regex(/^[a-z0-9-]{1,60}$/),
  answer: z.string().trim().max(600),
});

export type SaveAnswerResult = { ok: true } | { ok: false; message: string };

/** Saves one answer (only for a question of this CV, only on the user's own CV: RLS). */
export async function saveAnswer(
  input: z.input<typeof answerInput>,
): Promise<SaveAnswerResult> {
  const parsed = answerInput.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: "Réponse trop longue (600 caractères maximum).",
    };
  const supabase = await createClient();
  if (!supabase) return { ok: false, message: "Service indisponible." };

  const { data } = await supabase
    .from("cv_documents")
    .select("analysis, answers")
    .eq("id", parsed.data.cvId)
    .maybeSingle();
  const analysis = cvAnalysisSchema.safeParse(data?.analysis);
  if (!data || !analysis.success)
    return { ok: false, message: "CV introuvable." };
  if (!analysis.data.questions.some((q) => q.id === parsed.data.questionId)) {
    return { ok: false, message: "Question inconnue." };
  }

  const answers = answersSchema.catch({}).parse(data.answers);
  if (parsed.data.answer) answers[parsed.data.questionId] = parsed.data.answer;
  else delete answers[parsed.data.questionId];

  const { error } = await supabase
    .from("cv_documents")
    .update({ answers: toJson(answers) })
    .eq("id", parsed.data.cvId);
  if (error)
    return { ok: false, message: "Enregistrement impossible. Réessaie." };
  return { ok: true };
}
