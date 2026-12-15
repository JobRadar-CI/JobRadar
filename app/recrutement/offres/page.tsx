import type { Metadata } from "next";
import Link from "next/link";
import { Eye, Plus, Users } from "lucide-react";
import { JobStatusChip } from "@/components/features/recruiters/JobStatusChip";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { candidateCounts } from "@/lib/recruiters/candidates";
import { listCompanyJobs } from "@/lib/recruiters/jobs";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = { title: "Offres" };

const OK: Record<string, string> = {
  supprimee: "Brouillon supprimé.",
  "0": "L’action n’a pas marché. Réessaie.",
};

const dateFr = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
      })
    : null;

/** M5 · The company's offers: status, views, deadline. */
export default async function RecruiterOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const [{ ok }, space] = await Promise.all([searchParams, requireRecruiter()]);
  const [jobs, counts] = await Promise.all([
    listCompanyJobs(space),
    candidateCounts(space),
  ]);
  const live = jobs.filter((j) => j.status === "published" && !j.expired);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-extrabold text-navy">
            Offres
          </h1>
          <p className="text-muted">
            {live.length} en ligne · {jobs.length} au total
          </p>
        </div>
        <ButtonLink href="/recrutement/offres/nouvelle" size="compact">
          <Plus aria-hidden="true" className="size-5" /> Nouvelle offre
        </ButtonLink>
      </header>
      {ok && OK[ok] ? (
        <p
          role="status"
          className="rounded-field bg-mint-100 px-4 py-3 font-semibold text-mint-700"
        >
          {OK[ok]}
        </p>
      ) : null}
      {space.company.status !== "verified" ? (
        <p className="rounded-field bg-warn-50 px-4 py-3 text-navy">
          Ton entreprise est en vérification : tu peux préparer et soumettre tes
          offres, elles seront publiées après validation par notre équipe.
        </p>
      ) : null}

      {jobs.length === 0 ? (
        <EmptyState
          title="Pas encore d’offre"
          action={
            <ButtonLink href="/recrutement/offres/nouvelle">
              Créer ma première offre
            </ButtonLink>
          }
        >
          En 4 étapes : le poste, les détails, la candidature, puis l’aperçu tel
          que le verront les candidats.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                href={`/recrutement/offres/${job.id}`}
                className="block h-full"
              >
                <Card className="flex h-full flex-col gap-2 p-4 transition-shadow hover:shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg leading-tight font-bold text-navy">
                      {job.title}
                    </h2>
                    <JobStatusChip status={job.status} expired={job.expired} />
                  </div>
                  <p className="text-sm text-muted">
                    {[job.contractType, job.city].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-navy/80">
                    <span className="inline-flex items-center gap-1">
                      <Eye aria-hidden="true" className="size-4" /> {job.views}{" "}
                      vue{job.views > 1 ? "s" : ""}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users aria-hidden="true" className="size-4" />{" "}
                      {counts.perJob.get(job.id) ?? 0} candidature
                      {(counts.perJob.get(job.id) ?? 0) > 1 ? "s" : ""}
                    </span>
                    {job.status === "published" && job.expiresAt ? (
                      <span>Jusqu’au {dateFr(job.expiresAt)}</span>
                    ) : job.status === "draft" ? (
                      <span>Créée le {dateFr(job.createdAt)}</span>
                    ) : null}
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
