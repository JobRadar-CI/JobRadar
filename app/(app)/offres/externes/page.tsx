import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PaywallSheet } from "@/components/features/billing/PaywallSheet";
import { ExternalOfferForm } from "@/components/features/jobs/ExternalOfferForm";
import { JobCard } from "@/components/features/jobs/JobCard";
import { OffersTabs } from "@/components/features/jobs/OffersTabs";
import { getExternalOffers } from "@/lib/matching/queries";

export const metadata: Metadata = { title: "Mes offres externes" };

export default async function ExternalOffersPage({
  searchParams,
}: {
  searchParams: Promise<{
    limite?: string;
    masquee?: string;
    supprimee?: string;
  }>;
}) {
  const [offers, params] = await Promise.all([
    getExternalOffers(),
    searchParams,
  ]);
  if (!offers) redirect("/connexion?next=/offres/externes");
  const notice =
    params.masquee === "1"
      ? "Offre masquée. Tu la retrouves en bas de la liste."
      : params.supprimee === "1"
        ? "Offre supprimée."
        : null;

  return (
    <div className="flex flex-col gap-4 px-4 pt-4">
      {params.limite === "externes" ? (
        <PaywallSheet context="externes" depuis="/offres/externes" />
      ) : null}
      <h1 className="sr-only">Mes offres externes</h1>
      <OffersTabs current="externes" />
      {notice ? (
        <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
          {notice}
        </p>
      ) : null}
      <ExternalOfferForm />

      {!offers.personalised && offers.visible.length ? (
        <p className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy">
          <strong>Pour voir ton score sur ces offres</strong>, dépose ton CV :{" "}
          <Link
            href="/onboarding/cv"
            className="font-semibold text-blue underline"
          >
            commencer
          </Link>
          .
        </p>
      ) : null}

      {offers.visible.length ? (
        <section aria-labelledby="ext-list" className="flex flex-col gap-3">
          <h2
            id="ext-list"
            className="font-display text-lg font-bold text-navy"
          >
            Tes offres ({offers.visible.length})
          </h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {offers.visible.map((job, i) => (
              <JobCard key={job.id} job={job} index={i} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-center text-muted">
          {offers.hidden.length
            ? "Toutes tes offres externes sont masquées."
            : "Aucune offre externe pour l’instant. Ajoute la première ci-dessus."}
        </p>
      )}

      {offers.hidden.length ? (
        <details className="rounded-card border border-line bg-white p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy">
            Offres masquées ({offers.hidden.length})
          </summary>
          <ul className="mt-3 grid gap-3 lg:grid-cols-2">
            {offers.hidden.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
