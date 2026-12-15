import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FileText, Mail, MessageSquareText, UserRound } from "lucide-react";
import { z } from "zod";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ApplyForm } from "@/components/features/applications/ApplyForm";
import { Card } from "@/components/ui/Card";
import { getApplication, userSession } from "@/lib/applications/queries";
import { letterVariantSchema } from "@/lib/applications/schema";

export const metadata: Metadata = { title: "Postuler via JobRadar" };

/** M5 · What is shared with the company, then an explicit confirmation. */
export default async function ApplyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lettre?: string }>;
}) {
  const [{ id }, { lettre }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await userSession();
  if (!s) redirect(`/connexion?next=/candidatures/${id}/postuler`);
  const app = await getApplication(id, s);
  if (!app) notFound();
  const back = `/candidatures/${app.id}/preparer`;
  if (app.channel === "jobradar" || app.job?.applyMode !== "jobradar")
    redirect(back);
  const variant = letterVariantSchema.catch("standard").parse(lettre);
  const letter = app.drafts?.letters[variant] ?? app.coverLetter;
  const [{ data: profile }, { data: claims }] = await Promise.all([
    s.db
      .from("profiles")
      .select("full_name, phone, city")
      .eq("user_id", s.userId)
      .maybeSingle(),
    s.db.auth.getClaims(),
  ]);
  const email =
    typeof claims?.claims?.email === "string" ? claims.claims.email : null;
  const job = app.job;

  return (
    <>
      <ScreenHeader title="Postuler via JobRadar" backHref={back} />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-4 pb-6">
        <header>
          <h1 className="font-display text-2xl leading-tight font-extrabold text-navy">
            {job.title}
          </h1>
          <p className="text-muted">
            {[job.company, job.city].filter(Boolean).join(" · ")}
          </p>
        </header>

        <Card className="flex flex-col gap-3 border border-line">
          <h2 className="font-bold text-navy">
            Ce que {job.company ?? "l’entreprise"} va recevoir
          </h2>
          <ul className="flex flex-col gap-3 text-navy">
            <li className="flex gap-3">
              <FileText
                aria-hidden="true"
                size={22}
                className="shrink-0 text-blue"
              />
              <span>
                {app.tailoredCv
                  ? "Ton CV adapté à cette offre"
                  : "Ton CV amélioré"}{" "}
                <span className="text-muted">(en lecture seule)</span>
              </span>
            </li>
            <li className="flex gap-3">
              <Mail
                aria-hidden="true"
                size={22}
                className="shrink-0 text-blue"
              />
              <span>
                {letter ? "Ta lettre de motivation" : "Pas de lettre"}
                {letter ? (
                  <details className="mt-1">
                    <summary className="min-h-11 cursor-pointer content-center font-semibold text-blue">
                      Relire la lettre
                    </summary>
                    <p className="whitespace-pre-line text-sm text-muted">
                      {letter}
                    </p>
                  </details>
                ) : null}
              </span>
            </li>
            <li className="flex gap-3">
              <UserRound
                aria-hidden="true"
                size={22}
                className="shrink-0 text-blue"
              />
              <span>
                Tes coordonnées :{" "}
                {[profile?.full_name, profile?.phone, email, profile?.city]
                  .filter(Boolean)
                  .join(" · ") || "celles de ton profil"}
              </span>
            </li>
            {job.questions.length ? (
              <li className="flex gap-3">
                <MessageSquareText
                  aria-hidden="true"
                  size={22}
                  className="shrink-0 text-blue"
                />
                <span>Tes réponses aux questions ci-dessous</span>
              </li>
            ) : null}
          </ul>
          <p className="text-sm text-muted">
            Rien d’autre : ni ton profil complet, ni tes autres candidatures. Tu
            pourras suivre la réponse ici.
          </p>
        </Card>

        <Card className="border border-line">
          {job.questions.length ? (
            <h2 className="mb-3 font-bold text-navy">
              Les questions du recruteur
            </h2>
          ) : null}
          <ApplyForm
            applicationId={app.id}
            lettre={variant}
            questions={job.questions}
          />
        </Card>
      </div>
    </>
  );
}
