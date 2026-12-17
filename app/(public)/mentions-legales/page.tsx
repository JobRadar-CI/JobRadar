import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/features/help/PageIntro";
import { LEGAL, PENDING } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, hébergement et contact du service JobRadar.",
};

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-line py-3 last:border-b-0 sm:flex-row sm:gap-4">
      <dt className="font-semibold text-navy sm:w-56 sm:shrink-0">{label}</dt>
      <dd className="text-navy/80">{value ?? PENDING}</dd>
    </div>
  );
}

export default function LegalNoticePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pt-8 pb-16">
      <PageIntro title="Mentions légales">
        Mises à jour le {LEGAL.updatedAt}.
      </PageIntro>
      <section aria-labelledby="publisher-title">
        <h2
          id="publisher-title"
          className="font-display text-xl font-bold text-navy"
        >
          Éditeur
        </h2>
        <dl className="mt-2 rounded-card border border-line bg-white px-5">
          <Row label="Raison sociale" value={LEGAL.publisher} />
          <Row label="Adresse" value={LEGAL.address} />
          <Row label="Contact" value={LEGAL.contactEmail} />
          <Row label="Déclaration ARTCI" value={LEGAL.artciDeclaration} />
        </dl>
      </section>
      <section aria-labelledby="hosting-title">
        <h2
          id="hosting-title"
          className="font-display text-xl font-bold text-navy"
        >
          Hébergement
        </h2>
        <dl className="mt-2 rounded-card border border-line bg-white px-5">
          <Row
            label="Application"
            value="Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis"
          />
          <Row
            label="Base de données et fichiers"
            value="Supabase Inc. (serveurs en Irlande, Union européenne)"
          />
        </dl>
      </section>
      <p className="text-base text-navy/80">
        Le traitement de tes données est décrit dans la page{" "}
        <Link
          href="/confidentialite"
          className="font-semibold text-blue underline"
        >
          Confidentialité
        </Link>{" "}
        ; les règles d’utilisation dans les{" "}
        <Link href="/cgu" className="font-semibold text-blue underline">
          Conditions d’utilisation
        </Link>
        .
      </p>
    </div>
  );
}
