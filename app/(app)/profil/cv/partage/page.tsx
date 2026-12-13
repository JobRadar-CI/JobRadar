import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ShareLink } from "@/components/features/cv/ShareLink";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { getImprovedCv } from "@/lib/cv/improved";
import { activeShare, SHARE_DAYS } from "@/lib/cv/space";
import {
  createShareLinkAction,
  revokeShareLinkAction,
} from "@/lib/cv/space-actions";
import { DEMO_BLOCKED } from "@/lib/demo/config";

export const metadata: Metadata = { title: "Partager mon CV" };

const DONE: Record<string, string> = {
  cree: "Lien créé. Envoie-le au recruteur de ton choix.",
  revoque: "Lien retiré : plus personne ne peut ouvrir ton CV avec.",
};
const ERRORS: Record<string, string> = {
  demo: DEMO_BLOCKED,
  enregistrement: "Le lien n’a pas pu être créé. Réessaie.",
};

const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));

async function origin() {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function ShareCvPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/cv/partage");
  const [{ ok, erreur }, cv] = await Promise.all([
    searchParams,
    getImprovedCv(),
  ]);
  if (!cv) redirect("/profil/cv");
  const { data } = await s.db
    .from("cv_documents")
    .select("share_token, share_expires_at, share_hide_contact")
    .eq("id", cv.id)
    .maybeSingle();
  const active = activeShare(data);
  const url = active ? `${await origin()}/cv/${active.token}` : null;

  return (
    <>
      <ScreenHeader title="Partager mon CV" backHref="/profil/cv" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5 pb-8">
        <p className="text-muted">
          Un lien vers ton CV, en lecture seule, valable {SHARE_DAYS} jours. Tu
          peux le retirer à tout moment.
        </p>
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

        {active && url ? (
          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold text-navy">
              Lien actif
            </h2>
            <p className="text-navy">
              Valable jusqu’au {dateFr(active.expiresAt)}.{" "}
              {data?.share_hide_contact
                ? "Ton e-mail et ton téléphone sont masqués."
                : "Ton e-mail et ton téléphone sont visibles."}
            </p>
            <ShareLink url={url} />
            <form action={revokeShareLinkAction}>
              <SubmitButton
                variant="ghost"
                className="w-full text-[#b3262b]"
                pendingLabel="Retrait…"
              >
                Retirer le lien
              </SubmitButton>
            </form>
          </Card>
        ) : null}

        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold text-navy">
            {active ? "Créer un nouveau lien" : "Créer un lien"}
          </h2>
          {active ? (
            <p className="text-sm text-muted">
              L’ancien lien ne marchera plus.
            </p>
          ) : null}
          <form action={createShareLinkAction} className="flex flex-col gap-3">
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="showContact"
                className="size-6 accent-navy"
              />
              <span className="text-navy">
                Afficher mon e-mail et mon téléphone
              </span>
            </label>
            <SubmitButton className="w-full" pendingLabel="Création…">
              Créer le lien
            </SubmitButton>
          </form>
        </Card>
      </div>
    </>
  );
}
