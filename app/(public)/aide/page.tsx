import type { Metadata } from "next";
import Link from "next/link";
import { HelpSearch } from "@/components/features/help/HelpSearch";
import { PageIntro } from "@/components/features/help/PageIntro";
import { HELP_THEMES } from "@/lib/help/content";

export const metadata: Metadata = {
  title: "Aide",
  description:
    "Questions fréquentes sur JobRadar : compte, CV, offres, paiement en Mobile Money, sécurité et arnaques.",
};

export default function HelpPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HELP_THEMES.flatMap((t) =>
      t.entries.map((e) => ({
        "@type": "Question",
        name: e.q,
        acceptedAnswer: { "@type": "Answer", text: e.a },
      })),
    ),
  };
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-8 pb-16">
      <PageIntro eyebrow="Aide" title="Comment pouvons-nous t’aider ?">
        Les réponses aux questions les plus fréquentes. Tu ne trouves pas ?{" "}
        <Link href="/contact" className="font-semibold text-blue underline">
          Écris-nous
        </Link>
        .
      </PageIntro>
      <HelpSearch themes={HELP_THEMES} />
      <script
        type="application/ld+json"
        // Static text from lib/help/content.ts (never external content), "<" escaped.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
