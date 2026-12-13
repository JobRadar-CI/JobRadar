import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { DeleteAccount } from "@/components/features/profile/ProfileForms";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { userSession } from "@/lib/applications/queries";
import { DEMO_BLOCKED } from "@/lib/demo/config";
import { isDemoSession } from "@/lib/demo/session";
import { setAiConsentAction, setVisibilityAction } from "@/lib/profile/actions";

export const metadata: Metadata = { title: "Confidentialité" };

const DONE: Record<string, string> = {
  "ia-on": "C’est noté : Radar peut de nouveau analyser ton CV.",
  "ia-off":
    "C’est noté : Radar n’analysera plus ton CV. Tes offres restent visibles.",
  visible: "Ton profil sera visible par les recruteurs de JobRadar.",
  masque: "Ton profil est masqué aux recruteurs.",
};

const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/profil/confidentialite");
  const [{ ok, erreur }, { data: p }, demo] = await Promise.all([
    searchParams,
    s.db
      .from("profiles")
      .select("consent_ai_at, consent_visibility")
      .eq("user_id", s.userId)
      .maybeSingle(),
    isDemoSession(),
  ]);
  const consent = p?.consent_ai_at ?? null;
  const visible = p?.consent_visibility ?? false;

  return (
    <>
      <ScreenHeader title="Confidentialité" backHref="/profil" />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5 pb-8">
        {ok && DONE[ok] ? (
          <p
            role="status"
            className="rounded-card border border-mint-200 bg-mint-100 p-4 font-semibold text-navy"
          >
            {DONE[ok]}
          </p>
        ) : null}
        {erreur === "demo" ? (
          <p
            role="alert"
            className="rounded-card border border-danger bg-danger-50 p-4 font-semibold text-[#b3262b]"
          >
            {DEMO_BLOCKED}
          </p>
        ) : null}

        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold text-navy">
            Analyse de ton CV par Radar
          </h2>
          <p className="text-navy">
            {consent
              ? `Tu as accepté le ${dateFr(consent)}. Radar lit ton CV pour le noter, le refaire et te proposer des offres.`
              : "Tu n’as pas donné ton accord : Radar n’analyse pas ton CV. Tu pourras l’accepter au prochain dépôt de CV, ou ici."}
          </p>
          <form action={setAiConsentAction}>
            {consent ? null : <input type="hidden" name="consent" value="on" />}
            <SubmitButton
              variant={consent ? "secondary" : "primary"}
              className="w-full"
              pendingLabel="Enregistrement…"
            >
              {consent ? "Retirer mon accord" : "Donner mon accord"}
            </SubmitButton>
          </form>
          {consent ? (
            <p className="text-sm text-muted">
              Si tu retires ton accord, Radar arrête toute nouvelle analyse. Ce
              qui a déjà été fait reste dans ton compte jusqu’à ce que tu le
              supprimes.
            </p>
          ) : null}
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold text-navy">
            Visibilité auprès des recruteurs
          </h2>
          <p className="text-navy">
            {visible
              ? "Les recruteurs inscrits sur JobRadar pourront voir ton profil et te proposer un poste."
              : "Ton profil est masqué : les recruteurs ne le voient pas dans leurs recherches."}
          </p>
          <form action={setVisibilityAction}>
            {visible ? null : <input type="hidden" name="visible" value="on" />}
            <SubmitButton
              variant="secondary"
              className="w-full"
              pendingLabel="Enregistrement…"
            >
              {visible ? "Masquer mon profil" : "Rendre mon profil visible"}
            </SubmitButton>
          </form>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-bold text-navy">
            Tes données
          </h2>
          <p className="text-navy">
            Récupère tout ce que JobRadar garde sur toi, dans un fichier.{" "}
            <Link href="/confidentialite" className="text-blue underline">
              Lire la politique de confidentialité
            </Link>
          </p>
          <a
            href="/api/account/export"
            download
            className="flex min-h-12 items-center justify-center rounded-full border-2 border-navy px-6 font-bold text-navy"
          >
            Télécharger mes données
          </a>
          {demo ? (
            <p className="text-center text-sm text-muted">
              Le compte démo ne peut pas être supprimé : il est remis à zéro
              chaque nuit.
            </p>
          ) : (
            <DeleteAccount />
          )}
        </Card>
      </div>
    </>
  );
}
