import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageIntro } from "@/components/features/help/PageIntro";
import { buttonClasses } from "@/components/ui/Button";
import { ABOUT } from "@/lib/help/content";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "JobRadar, le coach emploi des chercheurs d’emploi de Côte d’Ivoire : CV refait sans rien inventer, offres qui te correspondent, candidatures prêtes.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-8 pb-16">
      <PageIntro eyebrow="Détectez votre avenir." title={ABOUT.title} />
      <div className="flex flex-col gap-4 text-base text-navy/90 sm:text-lg">
        {ABOUT.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <section
        aria-labelledby="values-title"
        className="rounded-card border border-line bg-white p-5"
      >
        <h2
          id="values-title"
          className="font-display text-xl font-bold text-navy"
        >
          {ABOUT.valuesTitle}
        </h2>
        <ul className="mt-3 flex flex-col gap-3">
          {ABOUT.values.map((v) => (
            <li key={v} className="flex gap-2 text-base text-navy">
              <Check
                aria-hidden="true"
                size={20}
                className="mt-0.5 shrink-0 text-mint-600"
              />
              {v}
            </li>
          ))}
        </ul>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link href="/inscription" className={buttonClasses("accent", "md")}>
          Commencer gratuitement
        </Link>
        <Link href="/contact" className={buttonClasses("secondary", "md")}>
          Nous écrire
        </Link>
      </div>
    </div>
  );
}
