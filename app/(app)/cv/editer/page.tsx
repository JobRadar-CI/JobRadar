import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { CvBuilder } from "@/components/features/cv/builder/CvBuilder";
import {
  BUILDER_TABS,
  type BuilderTab,
} from "@/components/features/cv/builder/tabs";
import { buttonClasses } from "@/components/ui/Button";
import { userSession } from "@/lib/applications/queries";
import { startFromForm } from "@/lib/cv/actions";
import { getImprovedCv } from "@/lib/cv/improved";
import { canUseTemplate, getCatalog } from "@/lib/cv/templates/catalog";
import { getBilling } from "@/lib/payments/billing";

export const metadata: Metadata = { title: "Créer mon CV" };

// « Rédiger avec Radar » waits for the model.
export const maxDuration = 120;

const ERRORS: Record<string, string> = {
  pdf: "Le PDF n’a pas pu être créé. Réessaie dans un instant.",
  cv: "Ton CV est introuvable. Recharge la page.",
  service: "Service indisponible pour le moment. Réessaie plus tard.",
};

/** CV builder (MODULES §M3): template, style, sections and preview of the same content. */
export default async function CvBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string; erreur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/cv/editer");
  const [{ onglet, erreur }, cv, catalog, billing, account] = await Promise.all(
    [
      searchParams,
      getImprovedCv(),
      getCatalog(s.db),
      getBilling(s.db, s.userId),
      s.db
        .from("profiles")
        .select("avatar_path")
        .eq("user_id", s.userId)
        .maybeSingle()
        .then((r) => r.data),
    ],
  );

  if (!cv)
    return (
      <>
        <ScreenHeader title="Créer mon CV" backHref="/profil/cv" />
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-10 text-center">
          <FileText aria-hidden="true" size={40} className="text-mint-600" />
          <h2 className="font-display text-xl font-bold text-navy">
            Pas encore de CV à mettre en forme
          </h2>
          <p className="text-muted">
            Dépose ton CV : Radar le lit, l’améliore avec toi, puis tu choisis
            son modèle ici.
          </p>
          <Link
            href="/onboarding/cv"
            className={buttonClasses("primary", "md", "w-full")}
          >
            Déposer mon CV
          </Link>
          <form action={startFromForm} className="w-full">
            <button
              type="submit"
              className={buttonClasses("secondary", "md", "w-full")}
            >
              Remplir moi-même, sans fichier
            </button>
          </form>
        </div>
      </>
    );

  let photoUrl: string | null = null;
  if (account?.avatar_path) {
    const { data } = await s.db.storage
      .from("cv")
      .createSignedUrl(account.avatar_path, 600);
    photoUrl = data?.signedUrl ?? null;
  }

  const tab = (BUILDER_TABS as readonly string[]).includes(onglet ?? "")
    ? (onglet as BuilderTab)
    : "contenu";

  return (
    <>
      <ScreenHeader title="Créer mon CV" backHref="/profil/cv" />
      <CvBuilder
        initialTab={tab}
        profile={cv.profile}
        initialLook={{ ...cv.look, template: cv.template }}
        catalog={catalog.map((t) => ({
          slug: t.slug,
          name: t.name,
          locked: !canUseTemplate(t, billing.plan),
        }))}
        photoUrl={photoUrl}
        error={erreur ? (ERRORS[erreur] ?? null) : null}
      />
    </>
  );
}
