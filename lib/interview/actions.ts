"use server";

import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { checkQuota } from "@/lib/payments/billing";
import { withinRateLimit } from "@/lib/security/rate-limit";
import { getInterviewCoach, type InterviewFeedback } from "./coach";
import { findQuestion } from "./questions";

export type FeedbackState =
  | { status: "idle" }
  | {
      status: "ok";
      feedback: InterviewFeedback;
      remaining: number | null;
    }
  | { status: "error"; message: string; upgrade?: boolean };

const input = z.object({
  questionId: z.string().min(1).max(60),
  answer: z
    .string()
    .trim()
    .min(10, "Écris au moins une phrase.")
    .max(2000, "2 000 caractères au plus."),
});

/** Radar's feedback on a practice answer: counted in the monthly quota. */
export async function reviewAnswer(
  _prev: FeedbackState,
  form: FormData,
): Promise<FeedbackState> {
  const parsed = input.safeParse({
    questionId: form.get("questionId"),
    answer: form.get("answer"),
  });
  if (!parsed.success)
    return { status: "error", message: parsed.error.issues[0]!.message };
  const question = findQuestion(parsed.data.questionId);
  if (!question) return { status: "error", message: "Question introuvable." };

  const s = await userSession();
  if (!s)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  if (!(await withinRateLimit(s.db, "interview_feedback")))
    return {
      status: "error",
      message: "Beaucoup d’essais d’un coup. Patiente quelques minutes.",
    };
  const quota = await checkQuota(s.db, "interview_feedback");
  if (!quota.allowed)
    return {
      status: "error",
      upgrade: true,
      message: `Tes ${quota.limit ?? ""} avis du mois sont utilisés. Les questions et conseils restent libres. Avec un pass, Radar relit jusqu’à 60 réponses par mois.`,
    };
  try {
    const feedback = await getInterviewCoach().review(
      question,
      parsed.data.answer,
    );
    return {
      status: "ok",
      feedback,
      remaining:
        quota.limit === null ? null : Math.max(0, quota.limit - quota.used),
    };
  } catch {
    console.warn("[interview] review failed");
    return {
      status: "error",
      message: "Radar n’a pas pu relire ta réponse. Réessaie.",
    };
  }
}
