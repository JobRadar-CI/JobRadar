import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QuestionFlow } from "@/components/features/onboarding/QuestionFlow";
import { getLatestCv } from "@/lib/cv/store";

export const metadata: Metadata = { title: "Questions de Radar" };

export default async function QuestionsPage() {
  const cv = await getLatestCv();
  if (!cv) redirect("/onboarding/cv");
  return (
    <QuestionFlow
      cvId={cv.id}
      questions={cv.analysis.questions}
      initialAnswers={cv.answers}
    />
  );
}
