import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RadarMark } from "@/components/ui/Logo";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { getLatestCv } from "@/lib/cv/store";

export const metadata: Metadata = { title: "Analyse de ton CV" };

export default async function AnalysisPage() {
  const cv = await getLatestCv();
  if (!cv) redirect("/onboarding/cv");
  const a = cv.analysis;
  const count = a.questions.length;
  const minutes = Math.max(1, Math.round(count / 3));

  return (
    <>
      <ScreenHeader title="Analyse de ton CV" backHref="/onboarding/cv" />
      <div className="flex flex-1 flex-col gap-4 px-4 pt-5 pb-6">
        <Card className="flex items-center gap-4">
          {a.source === "none" || a.criteria.length === 0 ? (
            <RadarMark size={64} />
          ) : (
            <ScoreRing score={a.score} size={92} />
          )}
          <div>
            <h2 className="font-display text-xl font-bold text-navy">
              {a.source === "image"
                ? "On ne lit pas encore les photos"
                : a.verdict}
            </h2>
            <p className="mt-1 text-muted">
              {a.source === "image"
                ? "Pas de souci : réponds à 8 questions et Radar construit ton CV. Ta photo est gardée dans ton compte pour plus tard."
                : a.verdictDetail}
            </p>
          </div>
        </Card>

        {a.strengths.length ? (
          <Card>
            <h3 className="mb-2 font-bold text-navy">Points forts</h3>
            <ul className="flex flex-col gap-2">
              {a.strengths.map((s, i) => (
                <li
                  key={s}
                  className="flex animate-rise items-start gap-2 text-navy"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <Check
                    aria-hidden="true"
                    size={18}
                    className="mt-0.5 shrink-0 text-mint-700"
                  />
                  {s}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {a.improvements.length ? (
          <Card>
            <h3 className="mb-2 font-bold text-navy">À améliorer</h3>
            <ul className="flex flex-col gap-2">
              {a.improvements.map((s, i) => (
                <li
                  key={s}
                  className="flex animate-rise items-start gap-2 text-navy"
                  style={{ animationDelay: `${(i + 3) * 40}ms` }}
                >
                  <span
                    aria-hidden="true"
                    className="w-[18px] shrink-0 text-center font-extrabold text-warn"
                  >
                    !
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        <Card tone="tip" className="flex items-center gap-3">
          <RadarMark size={40} />
          <p className="text-navy">
            <strong>Radar :</strong> {count} questions rapides
            {a.criteria.length ? (
              <>
                {" "}
                et je peux viser <strong>{a.targetScore}+/100</strong>.
              </>
            ) : (
              <> et je construis ton CV.</>
            )}
          </p>
        </Card>

        <div className="mt-auto pt-2">
          <ButtonLink href="/onboarding/questions" block>
            Répondre aux questions · {minutes} min
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
