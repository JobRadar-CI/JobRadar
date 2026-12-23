import type { Metadata } from "next";
import { ChevronRight, MessageCircleQuestion, PencilLine } from "lucide-react";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { PaywallSheet } from "@/components/features/billing/PaywallSheet";
import { CvUpload } from "@/components/features/onboarding/CvUpload";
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
        <div>
          <h2 className="font-display text-[26px] leading-tight font-extrabold text-navy">
            Ton CV en 3 étapes
          </h2>
          <ol className="mt-3 grid grid-cols-3 gap-2">
            {["Dépose-le", "Réponds à Radar", "Télécharge"].map((label, i) => (
              <li
                key={label}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span className="grid size-9 place-items-center rounded-full bg-mint-100 font-display font-extrabold text-mint-700">
                  {i + 1}
                </span>
                <span className="text-sm font-semibold text-navy">{label}</span>
              </li>
            ))}
          </ol>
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
        <form action={startWithoutCv} className="flex flex-col gap-3">
          <p className="font-bold text-navy">
            Pas de fichier ? Deux autres façons
          </p>
          <Way
            icon={<MessageCircleQuestion aria-hidden="true" size={22} />}
            title="Créer mon CV avec Radar"
            hint="Réponds à 8 questions, Radar rédige pour toi."
          />
          <Way
            formAction={startFromForm}
            icon={<PencilLine aria-hidden="true" size={22} />}
            title="Remplir moi-même"
            hint="Tu écris tes informations et choisis un modèle."
          />
        </form>
      </div>
    </>
  );
}

function Way({
  icon,
  title,
  hint,
  formAction,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  formAction?: () => void | Promise<void>;
}) {
  return (
    <button
      type="submit"
      formAction={formAction}
      className="flex min-h-16 items-center gap-3 rounded-card border border-line bg-white p-4 text-left transition-transform active:scale-[0.98]"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mint-100 text-mint-700">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-navy">{title}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
      <ChevronRight aria-hidden="true" size={20} className="text-muted" />
    </button>
  );
}
