import type { Metadata } from "next";
import Link from "next/link";
import { CandidateCard } from "@/components/features/recruiters/CandidateCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { listCandidates } from "@/lib/recruiters/candidates";
import { listCompanyJobs } from "@/lib/recruiters/jobs";
import {
  filterStages,
  STAGE_FILTERS,
  STAGE_LABELS,
  STAGES,
} from "@/lib/recruiters/pipeline";
import { requireRecruiter } from "@/lib/recruiters/queries";
import { cn } from "@/lib/ui/cn";

export const metadata: Metadata = { title: "Candidats" };

/** M5 · Applications received: tabs on a phone, pipeline columns on a computer. */
export default async function RecruiterCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ etape?: string; offre?: string }>;
}) {
  const [{ etape, offre }, space] = await Promise.all([
    searchParams,
    requireRecruiter(),
  ]);
  const jobs = await listCompanyJobs(space);
  const jobId = jobs.some((j) => j.id === offre) ? offre : undefined;
  const all = await listCandidates(space, { jobId });
  const stages = filterStages(etape);
  const shown = stages ? all.filter((c) => stages.includes(c.stage)) : all;
  const active = STAGE_FILTERS.find((f) => f.key === etape)?.key ?? "tous";
  const query = (next: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const e = next.etape ?? active;
    const o = "offre" in next ? next.offre : jobId;
    if (e !== "tous") p.set("etape", e);
    if (o) p.set("offre", o);
    const s = p.toString();
    return s ? `?${s}` : "?";
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-[26px] font-extrabold text-navy">
          Candidats
        </h1>
        <p className="text-muted">
          {all.length} candidature{all.length > 1 ? "s" : ""} · triées par
          correspondance avec le poste
        </p>
      </header>

      {jobs.length > 1 ? (
        <nav
          aria-label="Filtrer par offre"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          <Link
            href={query({ offre: undefined })}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold",
              !jobId
                ? "border-navy bg-navy text-white"
                : "border-line bg-white text-navy",
            )}
          >
            Toutes les offres
          </Link>
          {jobs
            .filter((j) => j.status !== "draft")
            .map((j) => (
              <Link
                key={j.id}
                href={query({ offre: j.id })}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold",
                  jobId === j.id
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-navy",
                )}
              >
                {j.title}
              </Link>
            ))}
        </nav>
      ) : null}

      {all.length === 0 ? (
        <EmptyState
          title="Pas encore de candidat"
          action={
            jobs.length === 0 ? (
              <ButtonLink href="/recrutement/offres/nouvelle">
                Publier une offre
              </ButtonLink>
            ) : undefined
          }
        >
          Les candidatures envoyées via JobRadar arrivent ici, triées par
          correspondance avec le poste.
        </EmptyState>
      ) : (
        <>
          <nav
            aria-label="Étapes"
            className="flex gap-2 overflow-x-auto pb-1 lg:hidden"
          >
            {STAGE_FILTERS.map((f) => (
              <Link
                key={f.key}
                href={query({ etape: f.key })}
                aria-current={active === f.key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold",
                  active === f.key
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-navy",
                )}
              >
                {f.label}
              </Link>
            ))}
          </nav>
          <div className="lg:hidden">
            {shown.length ? (
              <ul className="flex flex-col gap-3">
                {shown.map((c) => (
                  <li key={c.id}>
                    <CandidateCard c={c} showJob={!jobId} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Personne à cette étape.</p>
            )}
          </div>
          <div className="hidden gap-3 overflow-x-auto pb-2 lg:flex">
            {STAGES.map((stage) => {
              const column = all.filter((c) => c.stage === stage);
              return (
                <section
                  key={stage}
                  aria-label={STAGE_LABELS[stage]}
                  className="flex w-64 shrink-0 flex-col gap-2 rounded-card bg-white/60 p-2"
                >
                  <h2 className="px-1 font-bold text-navy">
                    {STAGE_LABELS[stage]}{" "}
                    <span className="font-normal text-muted">
                      ({column.length})
                    </span>
                  </h2>
                  {column.map((c) => (
                    <CandidateCard
                      key={c.id}
                      c={c}
                      showJob={!jobId}
                      showStage={false}
                    />
                  ))}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
