import type { Metadata } from "next";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { PaywallSheet } from "@/components/features/billing/PaywallSheet";
import { CvUpload } from "@/components/features/onboarding/CvUpload";
import { Stepper } from "@/components/ui/Stepper";
import { startFromForm, startWithoutCv } from "@/lib/cv/actions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mon CV" };

export default async function CvUploadPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; limite?: string }>;
}) {
  const { erreur, limite } = await searchParams;
  const supabase = await createClient();
  const { data: claims } = (await supabase?.auth.getClaims()) ?? { data: null };
  const userId = claims?.claims?.sub;
  const { data: profile } =
    supabase && userId
      ? await supabase
          .from("profiles")
          .select("consent_ai_at")
          .eq("user_id", userId)
          .maybeSingle()
      : { data: null };

  return (
    <>
      {limite === "cv" ? (
        <PaywallSheet context="cv" depuis="/onboarding/cv" />
      ) : null}
      <ScreenHeader title="Mon CV" backHref="/accueil" />
      <div className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-8">
        <Stepper total={4} current={3} />
        <div>
          <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
            Dépose ton CV
          </h2>
          <p className="mt-1 text-muted">
            Radar le lit, repère ce qui manque et te pose quelques questions.
          </p>
        </div>
        {erreur ? (
          <p
            role="alert"
            className="rounded-field bg-danger-50 px-4 py-3 text-sm font-semibold text-[#b3262b]"
          >
            Un problème est survenu. Réessaie dans un instant.
          </p>
        ) : null}
        <CvUpload needsConsent={!profile?.consent_ai_at} />
        <form
          action={startWithoutCv}
          className="rounded-card border border-mint-200 bg-mint-100 p-4"
        >
          <p className="font-bold text-navy">Pas de CV ?</p>
          <p className="mt-1 text-navy">
            Pas de souci. Réponds à 8 questions et Radar te crée ton premier CV.
          </p>
          <button
            type="submit"
            className="mt-2 inline-flex min-h-11 items-center font-bold text-blue underline-offset-4 hover:underline"
          >
            Créer mon CV avec Radar →
          </button>
          <button
            type="submit"
            formAction={startFromForm}
            className="mt-2 ml-0 inline-flex min-h-11 items-center font-bold text-blue underline-offset-4 hover:underline sm:ml-5"
          >
            Remplir moi-même →
          </button>
        </form>
      </div>
    </>
  );
}
