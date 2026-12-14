import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { CvSheet } from "@/components/features/cv/CvSheet";
import { FitSheet } from "@/components/features/cv/FitSheet";
import { buttonClasses } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Logo";
import { getSharedCv } from "@/lib/cv/shared";
import { layoutInput } from "@/lib/cv/templates/input";
import { sheetWidthPx } from "@/lib/cv/templates/style";

export const metadata: Metadata = {
  title: "CV partagé",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const dateFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(
    new Date(iso),
  );

/** Read-only page of a CV shared by link (M3). No account needed. */
export default async function SharedCvPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const shared = await getSharedCv(token);
  const input =
    shared.status === "ok" ? layoutInput(shared.profile, shared.look) : null;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="flex items-center justify-between border-b border-line bg-white px-4 py-3">
        <Link href="/" aria-label="JobRadar, accueil">
          <Wordmark size={30} />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-6 pb-10">
        {shared.status === "ok" ? (
          <>
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-mint-700 uppercase">
                CV partagé
              </p>
              <h1 className="font-display text-2xl font-extrabold text-navy">
                {shared.profile.identity.fullName ?? "CV"}
              </h1>
              <p className="text-muted">
                Lien valable jusqu’au {dateFr(shared.expiresAt)}.
              </p>
            </div>
            <FitSheet
              pageWidthPx={sheetWidthPx(input!)}
              className="overflow-hidden rounded-[18px] border border-line"
            >
              <CvSheet input={input!} label="CV partagé" />
            </FitSheet>
            <a
              href={`/cv/${encodeURIComponent(token)}/pdf`}
              className={buttonClasses("primary", "md", "w-full")}
            >
              <Download aria-hidden="true" size={20} />
              Télécharger en PDF
            </a>
            <p className="text-center text-sm text-muted">
              CV préparé avec JobRadar.{" "}
              <Link href="/" className="text-blue underline">
                Découvrir JobRadar
              </Link>
            </p>
          </>
        ) : (
          <section className="flex flex-col items-center gap-3 rounded-card border border-line bg-white p-6 text-center">
            <h1 className="font-display text-2xl font-extrabold text-navy">
              Lien expiré
            </h1>
            <p className="text-navy">
              Ce lien de CV n’est plus valable : il a expiré ou la personne l’a
              retiré. Demande-lui de t’en envoyer un nouveau.
            </p>
            <Link href="/" className={buttonClasses("secondary", "md")}>
              Découvrir JobRadar
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
