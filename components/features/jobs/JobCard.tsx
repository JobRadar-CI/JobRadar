import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Clock, TriangleAlert, Zap } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { hasSalary, publishedLabel, salaryLabel } from "@/lib/jobs/display";
import { citiesLabel } from "@/lib/matching/group";
import type { JobCard as JobCardData } from "@/lib/matching/queries";
import { cn } from "@/lib/ui/cn";
import { CompanyBadge } from "./CompanyBadge";
import { DismissibleOffer } from "./DismissibleOffer";
import { PanelLink } from "./PanelLink";

/** Offer in the list (maquette 8). The whole card opens the offer; with dismissible,
 * a "Pas pour moi" button sits under it (M6). */
export function JobCard({
  job,
  index = 0,
  dismissible = false,
  panelHref,
  selected = false,
}: {
  job: JobCardData;
  index?: number;
  dismissible?: boolean;
  /** On computers, opens the offer next to the list instead (M12). */
  panelHref?: string;
  selected?: boolean;
}) {
  const where = [job.company ?? "Recruteur non identifié", citiesLabel(job)]
    .filter(Boolean)
    .join(" · ");
  const wrap = (card: ReactNode) =>
    dismissible ? (
      <DismissibleOffer jobId={job.id} title={job.title}>
        {card}
      </DismissibleOffer>
    ) : (
      card
    );
  return (
    <li
      className="min-w-0 animate-rise"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      {wrap(
        <PanelLink
          href={`/offres/${job.id}`}
          panelHref={panelHref}
          aria-current={selected ? "true" : undefined}
          className={cn(
            "flex flex-col gap-3 rounded-card border bg-white p-4 transition-transform duration-150 ease-soft active:scale-[0.99]",
            job.isSuspicious ? "border-danger/40" : "border-line",
            selected && "lg:border-navy lg:ring-2 lg:ring-navy",
          )}
        >
          <div className="flex items-start gap-3">
            <CompanyBadge company={job.company} />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg leading-snug font-bold text-navy">
                {job.title}
              </h3>
              <p className="text-sm text-muted">{where}</p>
            </div>
            {job.isSuspicious ? (
              <Chip tone="danger" className="shrink-0">
                <TriangleAlert aria-hidden="true" size={14} />
                Suspecte
              </Chip>
            ) : job.score !== null ? (
              <div className="flex shrink-0 flex-col items-center gap-0.5">
                <ScoreRing score={job.score} size={64} />
                <span className="text-xs font-semibold text-muted">match</span>
              </div>
            ) : null}
          </div>

          {job.isSuspicious ? null : (
            <>
              <div className="flex flex-wrap gap-2">
                {job.earlyApplicant ? (
                  <Chip tone="mint">
                    <Zap aria-hidden="true" size={14} />
                    Candidat précoce
                  </Chip>
                ) : null}
                {job.contractType ? <Chip>{job.contractType}</Chip> : null}
                {hasSalary(job.salaryMin, job.salaryMax) ? (
                  <Chip>{salaryLabel(job.salaryMin, job.salaryMax)}</Chip>
                ) : null}
                {job.publishedAt ? (
                  <Chip>
                    <Clock aria-hidden="true" size={14} />
                    {publishedLabel(job.publishedAt)}
                  </Chip>
                ) : null}
              </div>
              {job.highlights.length ? (
                <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-navy">
                  {job.highlights.slice(0, 3).map((reason) => (
                    <li
                      key={reason.text}
                      className="flex min-w-0 items-start gap-1"
                    >
                      {reason.ok ? (
                        <Check
                          aria-label="Atout"
                          size={16}
                          className="mt-0.5 shrink-0 text-mint-700"
                        />
                      ) : (
                        <span
                          aria-label="À noter"
                          className="shrink-0 font-bold text-[#9a5b00]"
                        >
                          !
                        </span>
                      )}
                      {reason.text}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </PanelLink>,
      )}
    </li>
  );
}

/** Compact version for the dashboard (maquette 7). */
export function JobRow({ job }: { job: JobCardData }) {
  const meta = [job.company, citiesLabel(job), job.contractType]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="min-w-0">
      <Link
        href={`/offres/${job.id}`}
        className="flex items-center gap-3 rounded-card border border-line bg-white p-4 transition-transform duration-150 ease-soft active:scale-[0.99]"
      >
        <CompanyBadge company={job.company} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-snug font-bold text-navy">
            {job.title}
          </h3>
          <p className="text-sm text-muted">{meta}</p>
        </div>
        {job.score !== null ? <ScoreRing score={job.score} size={60} /> : null}
      </Link>
    </li>
  );
}
