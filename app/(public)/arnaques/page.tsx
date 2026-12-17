import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { PageIntro } from "@/components/features/help/PageIntro";
import { buttonClasses } from "@/components/ui/Button";
import { SCAM_GUIDE } from "@/lib/help/content";

export const metadata: Metadata = {
  title: "Reconnaître une fausse offre",
  description:
    "Frais demandés, salaire trop beau, numéro personnel seulement : les signaux d’une fausse offre d’emploi en Côte d’Ivoire et que faire.",
};

export default function ScamGuidePage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pt-8 pb-16">
      <PageIntro eyebrow="Sécurité" title={SCAM_GUIDE.title}>
        {SCAM_GUIDE.intro}
      </PageIntro>
      <ul className="grid gap-4 sm:grid-cols-2">
        {SCAM_GUIDE.signs.map((s) => (
          <li
            key={s.title}
            className="flex gap-4 rounded-card border border-line bg-white p-5"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-danger-50 text-danger">
              <ShieldAlert aria-hidden="true" size={22} />
            </span>
            <span>
              <span className="block font-display text-lg font-bold text-navy">
                {s.title}
              </span>
              <span className="mt-1 block text-base text-navy/80">
                {s.text}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <section
        aria-labelledby="actions-title"
        className="rounded-card border border-mint-200 bg-mint-100 p-5"
      >
        <h2
          id="actions-title"
          className="font-display text-xl font-bold text-navy"
        >
          {SCAM_GUIDE.actionsTitle}
        </h2>
        <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-base text-navy">
          {SCAM_GUIDE.actions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/contact?sujet=arnaque"
            className={buttonClasses("primary", "md")}
          >
            Signaler une offre
          </Link>
          <Link
            href="/aide#securite"
            className={buttonClasses("secondary", "md")}
          >
            Voir l’aide
          </Link>
        </div>
      </section>
    </div>
  );
}
