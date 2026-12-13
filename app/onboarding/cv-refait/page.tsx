import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Stepper } from "@/components/ui/Stepper";
import { getLatestCv } from "@/lib/cv/store";

export const metadata: Metadata = { title: "Ton CV refait" };

/** Lot 4 will show the rewritten CV here (maquette 6). For now: answers recap. */
export default async function RewrittenCvPage() {
  const cv = await getLatestCv();
  if (!cv) redirect("/onboarding/cv");
  const answered = cv.analysis.questions.filter((q) => cv.answers[q.id]);

  return (
    <>
      <ScreenHeader title="Ton CV refait" backHref="/onboarding/questions" />
      <div className="flex flex-1 flex-col gap-4 px-4 pt-5 pb-6">
        <Stepper total={4} current={4} />
        <div className="flex items-start gap-3">
          <CircleCheck
            aria-hidden="true"
            size={28}
            className="mt-1 shrink-0 text-mint-700"
          />
          <div>
            <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
              Merci, c’est noté !
            </h2>
            <p className="mt-1 text-muted">
              {answered.length} réponse{answered.length > 1 ? "s" : ""}{" "}
              enregistrée
              {answered.length > 1 ? "s" : ""}. Radar s’en servira pour refaire
              ton CV, sans rien inventer.
            </p>
          </div>
        </div>

        {answered.length ? (
          <Card>
            <h3 className="mb-2 font-bold text-navy">Tes réponses</h3>
            <dl className="flex flex-col gap-3">
              {answered.map((q) => (
                <div key={q.id}>
                  <dt className="text-sm text-muted">
                    {q.text.replace(/\*\*/g, "")}
                  </dt>
                  <dd className="font-semibold text-navy">
                    {cv.answers[q.id]}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        ) : null}

        <Card tone="tip">
          <p className="text-navy">
            Le CV refait, avec tes changements surlignés et son PDF, arrive très
            bientôt.
          </p>
        </Card>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <ButtonLink href="/accueil" block>
            Aller à mon tableau de bord
          </ButtonLink>
          <ButtonLink href="/onboarding/questions" variant="secondary" block>
            Modifier mes réponses
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
