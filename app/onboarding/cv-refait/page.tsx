import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Download } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CvPreview } from "@/components/features/cv/CvPreview";
import { UsefulAction } from "@/components/features/pwa/InstallInvite";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Stepper } from "@/components/ui/Stepper";
import { getImprovedCv } from "@/lib/cv/improved";
import { getTemplate, isCvTemplate } from "@/lib/cv/templates/manifest";

export const metadata: Metadata = { title: "Ton nouveau CV" };

const ERRORS: Record<string, string> = {
  pdf: "Le PDF n’a pas pu être créé. Réessaie dans un instant.",
  cv: "On n’a pas retrouvé ton CV. Recommence depuis le dépôt du CV.",
  service: "Le service n’est pas encore ouvert.",
};

export default async function RewrittenCvPage({
  searchParams,
}: {
  searchParams: Promise<{ modele?: string; erreur?: string }>;
}) {
  const params = await searchParams;
  const cv = await getImprovedCv();
  if (!cv) redirect("/onboarding/cv");

  const template = isCvTemplate(params.modele) ? params.modele : cv.template;
  const other = template === "clair" ? "moderne" : "clair";
  const error = params.erreur ? ERRORS[params.erreur] : null;

  return (
    <>
      <UsefulAction />
      <ScreenHeader title="Ton nouveau CV" backHref="/onboarding/questions" />
      <div className="flex flex-1 flex-col gap-4 px-4 pt-5 pb-6">
        <Stepper total={4} current={4} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2" aria-label="Score de ton CV">
            {cv.scoreBefore !== null ? (
              <>
                <Chip>Avant {cv.scoreBefore}</Chip>
                <ArrowRight aria-hidden="true" size={20} />
              </>
            ) : null}
            <Chip tone="dark">Après {cv.scoreAfter}/100</Chip>
          </p>
          <Link
            href={`/onboarding/cv-refait?modele=${other}`}
            replace
            scroll={false}
            className="inline-flex min-h-11 items-center"
            aria-label={`Modèle : ${getTemplate(template).name}. Passer au modèle ${getTemplate(other).name}`}
          >
            <Chip tone="mint">Modèle : {getTemplate(template).name}</Chip>
          </Link>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-[14px] bg-danger-50 px-4 py-3 text-[#b3262b]"
          >
            {error}
          </p>
        ) : null}

        <CvPreview
          profile={cv.profile}
          changes={cv.changes}
          template={template}
        />

        <p className="text-muted">
          {cv.userEdited
            ? "Tu as modifié ce CV toi-même : Radar n’y touche plus."
            : cv.changes.length
              ? "Surligné : ce que Radar a ajouté ou reformulé. Rien n’est inventé, tout vient de tes réponses."
              : "Radar n’a rien eu à ajouter : réponds à quelques questions pour enrichir ton CV."}
        </p>

        {!cv.profile.identity.fullName ? (
          <Card tone="tip">
            <p className="text-navy">
              Ton nom n’apparaît pas encore.{" "}
              <Link
                href="/profil/informations"
                className="font-semibold text-blue underline"
              >
                Complète ton profil
              </Link>{" "}
              ou ajoute-le avec « Modifier un passage ».
            </p>
          </Card>
        ) : null}

        <div className="mt-auto flex flex-col gap-3 pt-2">
          {/* A plain link: the PDF is generated on the server and opened through a 10-minute signed URL. */}
          <a
            href={`/api/cv/pdf?modele=${template}`}
            className={buttonClasses("primary", "md", "w-full")}
          >
            <Download aria-hidden="true" size={20} />
            Télécharger le PDF
          </a>
          <ButtonLink
            href="/onboarding/cv-refait/modifier"
            variant="secondary"
            block
          >
            Modifier un passage
          </ButtonLink>
          <ButtonLink href="/accueil" variant="ghost" block>
            Aller à mon tableau de bord
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
