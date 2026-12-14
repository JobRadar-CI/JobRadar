import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ChevronRight,
  Download,
  FileText,
  Palette,
  PenLine,
  RefreshCw,
  Share2,
  Trash2,
} from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CvPreview } from "@/components/features/cv/CvPreview";
import { buttonClasses, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { DEMO_BLOCKED } from "@/lib/demo/config";
import { getImprovedCv } from "@/lib/cv/improved";
import { getTemplate } from "@/lib/cv/templates/manifest";
import { activeShare, improvementTips } from "@/lib/cv/space";
import { deleteTailoredCvAction } from "@/lib/cv/space-actions";
import { getLatestCv } from "@/lib/cv/store";

export const metadata: Metadata = { title: "Mon CV" };

const DONE: Record<string, string> = {
  modele: "Modèle enregistré : ton PDF utilisera ce modèle.",
  modifie: "Modifications enregistrées.",
  reponses: "Réponses enregistrées : ton CV est à jour.",
  supprime: "CV adapté supprimé.",
};
const ERRORS: Record<string, string> = {
  demo: DEMO_BLOCKED,
  version: "Cette version est introuvable.",
  pdf: "Le PDF n’a pas pu être créé. Réessaie dans un instant.",
  cv: "On n’a pas retrouvé ton CV.",
};

const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));

export default async function MyCvPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/cv");
  const [{ ok, erreur }, cv, latest] = await Promise.all([
    searchParams,
    getImprovedCv(),
    getLatestCv(),
  ]);

  if (!cv) {
    return (
      <>
        <ScreenHeader title="Mon CV" backHref="/profil" />
        <div className="px-4 pt-8 pb-8">
          <EmptyState
            title="Pas encore de CV"
            action={
              <ButtonLink href="/onboarding/cv" block>
                Créer mon CV
              </ButtonLink>
            }
          >
            Dépose ton CV (PDF, Word ou photo), ou réponds à 8 questions : Radar
            en fait un CV clair, prêt à télécharger.
          </EmptyState>
        </div>
      </>
    );
  }

  const [{ data: docs }, { data: current }] = await Promise.all([
    s.db
      .from("cv_documents")
      .select("id, kind, title, source_path, created_at, updated_at, analysis")
      .in("kind", ["original", "tailored"])
      .order("created_at", { ascending: false })
      .limit(30),
    s.db
      .from("cv_documents")
      .select("updated_at, share_token, share_expires_at")
      .eq("id", cv.id)
      .maybeSingle(),
  ]);
  const originals = (docs ?? []).filter((d) => d.kind === "original");
  const tailored = (docs ?? []).filter((d) => d.kind === "tailored");
  const shared = activeShare(current ?? null)?.expiresAt ?? null;
  const tips = improvementTips(cv.profile, latest?.analysis.questions ?? [], {
    userEdited: cv.userEdited,
  });

  return (
    <>
      <ScreenHeader title="Mon CV" backHref="/profil" />
      <div className="flex flex-col gap-5 px-4 pt-5 pb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start lg:gap-8 lg:px-8">
        <div className="flex flex-col gap-4 lg:order-2">
          {ok && DONE[ok] ? (
            <p
              role="status"
              className="rounded-card border border-mint-200 bg-mint-100 p-4 font-semibold text-navy"
            >
              {DONE[ok]}
            </p>
          ) : null}
          {erreur && ERRORS[erreur] ? (
            <p
              role="alert"
              className="rounded-card border border-danger bg-danger-50 p-4 font-semibold text-[#b3262b]"
            >
              {ERRORS[erreur]}
            </p>
          ) : null}

          <Card className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={cv.scoreAfter} size={72} />
              <div className="min-w-0">
                <h2 className="font-display text-xl font-extrabold text-navy">
                  Mon CV actuel
                </h2>
                <p className="text-muted">
                  Modèle {getTemplate(cv.template).name}
                  {current?.updated_at
                    ? ` · mis à jour le ${dateFr(current.updated_at)}`
                    : ""}
                </p>
                {shared ? (
                  <Chip tone="blue" className="mt-1">
                    Partagé jusqu’au {dateFr(shared)}
                  </Chip>
                ) : null}
              </div>
            </div>
            <a
              href={`/api/cv/pdf?depuis=cv`}
              className={buttonClasses("primary", "md", "w-full")}
            >
              <Download aria-hidden="true" size={20} />
              Télécharger mon CV
            </a>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  href: "/onboarding/cv-refait/modifier?depuis=cv",
                  label: "Modifier un passage",
                  icon: PenLine,
                },
                {
                  href: "/cv/editer?onglet=modele",
                  label: "Modèle et style",
                  icon: Palette,
                },
                {
                  href: "/profil/cv/partage",
                  label: "Partager",
                  icon: Share2,
                },
                {
                  href: "/onboarding/cv",
                  label: "Refaire avec Radar",
                  icon: RefreshCw,
                },
              ].map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-14 items-center gap-2 rounded-card border border-line bg-white px-3 py-2 font-semibold text-navy hover:border-navy"
                >
                  <Icon aria-hidden="true" size={18} className="shrink-0" />
                  {label}
                </Link>
              ))}
            </div>
          </Card>

          <section aria-labelledby="tips-title">
            <h2
              id="tips-title"
              className="mb-2 font-display text-lg font-bold text-navy"
            >
              Améliorer encore
            </h2>
            {tips.length ? (
              <ul className="flex flex-col gap-2">
                {tips.map((tip) => (
                  <li key={tip.id}>
                    <Link
                      href={tip.href}
                      className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-white px-4 py-3 hover:border-navy"
                    >
                      <span className="min-w-0 flex-1 text-navy">
                        {tip.label}
                      </span>
                      <Chip tone="mint">+{tip.points} pts</Chip>
                      <ChevronRight
                        aria-hidden="true"
                        size={18}
                        className="text-muted"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Card tone="tip">
                <p className="text-navy">
                  Ton CV coche tous les critères du score. Bravo !
                </p>
              </Card>
            )}
          </section>

          <section aria-labelledby="versions-title">
            <h2
              id="versions-title"
              className="mb-2 font-display text-lg font-bold text-navy"
            >
              Mes versions
            </h2>
            <ul className="flex flex-col gap-2">
              <li className="flex min-h-14 items-center gap-3 rounded-card border border-navy bg-white px-4 py-3">
                <FileText aria-hidden="true" size={20} className="text-navy" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-navy">
                    CV refait par Radar
                  </span>
                  <span className="block text-sm text-muted">
                    Version actuelle · {cv.scoreAfter}/100
                  </span>
                </span>
                <a
                  href="/api/cv/pdf?depuis=cv"
                  className="min-h-11 content-center font-semibold text-blue"
                >
                  Ouvrir
                </a>
              </li>
              {originals.map((d) => (
                <li
                  key={d.id}
                  className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-white px-4 py-3"
                >
                  <FileText
                    aria-hidden="true"
                    size={20}
                    className="text-muted"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-navy">
                      {d.source_path ? "CV déposé" : "Réponses à Radar"}
                    </span>
                    <span className="block text-sm text-muted">
                      Original · {dateFr(d.created_at)}
                    </span>
                  </span>
                  {d.source_path ? (
                    <a
                      href={`/api/cv/original?id=${d.id}`}
                      className="min-h-11 content-center font-semibold text-blue"
                    >
                      Ouvrir
                    </a>
                  ) : null}
                </li>
              ))}
              {tailored.map((d) => (
                <li
                  key={d.id}
                  className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-white px-4 py-3"
                >
                  <FileText
                    aria-hidden="true"
                    size={20}
                    className="text-mint-700"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-navy">
                      {d.title ?? "CV adapté à une offre"}
                    </span>
                    <span className="block text-sm text-muted">
                      Adapté à l’offre · {dateFr(d.updated_at)}
                    </span>
                  </span>
                  <a
                    href={`/api/cv/pdf?document=${d.id}`}
                    className="min-h-11 content-center font-semibold text-blue"
                  >
                    Ouvrir
                  </a>
                  <details className="group relative">
                    <summary
                      aria-label={`Supprimer ${d.title ?? "ce CV adapté"}`}
                      className="grid size-11 cursor-pointer list-none place-items-center rounded-full text-[#b3262b] hover:bg-danger-50 [&::-webkit-details-marker]:hidden"
                    >
                      <Trash2 aria-hidden="true" size={18} />
                    </summary>
                    <form
                      action={deleteTailoredCvAction}
                      className="absolute right-0 z-10 mt-1 flex w-60 flex-col gap-2 rounded-card border border-danger bg-white p-3 shadow-lg"
                    >
                      <input type="hidden" name="id" value={d.id} />
                      <p className="text-sm text-navy">
                        Supprimer ce CV adapté ? Ta candidature garde sa lettre.
                      </p>
                      <SubmitButton
                        className="bg-danger hover:bg-[#c93a3f]"
                        pendingLabel="Suppression…"
                      >
                        Oui, supprimer
                      </SubmitButton>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:order-1">
          <CvPreview
            profile={cv.profile}
            changes={[]}
            template={cv.template}
            label="Aperçu de mon CV"
          />
        </div>
      </div>
    </>
  );
}
