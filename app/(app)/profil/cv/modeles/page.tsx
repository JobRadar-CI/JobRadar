import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CvPreview } from "@/components/features/cv/CvPreview";
import { Chip } from "@/components/ui/Chip";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { getImprovedCv } from "@/lib/cv/improved";
import {
  CV_TEMPLATES,
  isPremiumTemplate,
  TEMPLATE_HINTS,
  TEMPLATE_LABELS,
} from "@/lib/cv/pdf/format";
import { chooseTemplateAction } from "@/lib/cv/space-actions";
import { DEMO_BLOCKED } from "@/lib/demo/config";
import { getBilling } from "@/lib/payments/billing";
import { cn } from "@/lib/ui/cn";

export const metadata: Metadata = { title: "Modèles de CV" };

const ERRORS: Record<string, string> = {
  demo: DEMO_BLOCKED,
  modele: "Ce modèle n’existe pas.",
  enregistrement: "Enregistrement impossible. Réessaie.",
};

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/cv/modeles");
  const [{ erreur }, cv, billing] = await Promise.all([
    searchParams,
    getImprovedCv(),
    getBilling(s.db, s.userId),
  ]);
  if (!cv) redirect("/profil/cv");
  const hasPass = billing.plan !== "free";

  return (
    <>
      <ScreenHeader title="Modèles de CV" backHref="/profil/cv" />
      <div className="flex flex-col gap-4 px-4 pt-5 pb-8 lg:px-8">
        <p className="text-muted">
          Tous les modèles tiennent sur une colonne, avec du vrai texte : les
          logiciels de recrutement les lisent sans erreur.
        </p>
        {erreur && ERRORS[erreur] ? (
          <p
            role="alert"
            className="rounded-card border border-danger bg-danger-50 p-4 font-semibold text-[#b3262b]"
          >
            {ERRORS[erreur]}
          </p>
        ) : null}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CV_TEMPLATES.map((t) => {
            const current = t === cv.template;
            const locked = isPremiumTemplate(t) && !hasPass;
            return (
              <li
                key={t}
                className={cn(
                  "flex flex-col gap-3 rounded-card border bg-white p-3",
                  current ? "border-navy ring-2 ring-navy" : "border-line",
                )}
              >
                {/* Miniature: the user's own CV in this template, scaled down. */}
                <div
                  aria-hidden="true"
                  className="relative h-56 overflow-hidden rounded-[12px] border border-line bg-bg"
                >
                  <div className="pointer-events-none w-[200%] origin-top-left scale-50">
                    <CvPreview
                      profile={cv.profile}
                      changes={[]}
                      template={t}
                      label=""
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-navy">
                    {TEMPLATE_LABELS[t]}
                  </h2>
                  {current ? <Chip tone="dark">Actuel</Chip> : null}
                  {isPremiumTemplate(t) ? <Chip tone="mint">Pass</Chip> : null}
                </div>
                <p className="flex-1 text-sm text-muted">{TEMPLATE_HINTS[t]}</p>
                {current ? null : (
                  <form action={chooseTemplateAction}>
                    <input type="hidden" name="template" value={t} />
                    <SubmitButton
                      variant={locked ? "secondary" : "primary"}
                      className="w-full"
                      pendingLabel="Enregistrement…"
                    >
                      {locked ? "Débloquer avec un pass" : "Choisir ce modèle"}
                    </SubmitButton>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
