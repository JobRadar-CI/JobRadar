import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QuestionFlow } from "@/components/features/onboarding/QuestionFlow";
import { getLatestCv } from "@/lib/cv/store";

export const metadata: Metadata = { title: "Questions de Radar" };

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; depuis?: string }>;
}) {
  const [cv, { q, depuis }] = await Promise.all([getLatestCv(), searchParams]);
  if (!cv) redirect("/onboarding/cv");
  return (
    <QuestionFlow
      cvId={cv.id}
      questions={cv.analysis.questions}
      initialAnswers={cv.answers}
      startId={q}
      // Only the "Mon CV" space sends people back elsewhere than the onboarding.
      doneHref={depuis === "cv" ? "/profil/cv?ok=reponses" : undefined}
    />
  );
}
