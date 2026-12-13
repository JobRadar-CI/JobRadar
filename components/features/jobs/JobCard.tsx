import Link from "next/link";
import { Check, TriangleAlert } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { publishedLabel, salaryLabel } from "@/lib/jobs/display";
import { citiesLabel } from "@/lib/matching/group";
import type { JobCard as JobCardData } from "@/lib/matching/queries";
import { cn } from "@/lib/ui/cn";
import { CompanyBadge } from "./CompanyBadge";

/** Offer in the list (maquette 8). The whole card opens the offer. */
export function JobCard({
  job,
  index = 0,
}: {
  job: JobCardData;
  index?: number;
}) {
  const where = [job.company ?? "Recruteur non identifié", citiesLabel(job)]
    .filter(Boolean)
    .join(" · ");
  return (
    <li
      className="min-w-0 animate-rise"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <Link
        href={`/offres/${job.id}`}
        className={cn(
          "flex flex-col gap-3 rounded-card border bg-white p-4 transition-transform duration-150 ease-soft active:scale-[0.99]",
          job.isSuspicious ? "border-danger/40" : "border-line",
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
            <ScoreRing score={job.score} size={60} />
          ) : null}
        </div>

        {job.isSuspicious ? null : (
          <>
            <div className="flex flex-wrap gap-2">
              {job.contractType ? <Chip>{job.contractType}</Chip> : null}
              <Chip>{salaryLabel(job.salaryMin, job.salaryMax)}</Chip>
              {job.publishedAt ? (
                <Chip>{publishedLabel(job.publishedAt)}</Chip>
              ) : null}
            </div>
            {job.reasons.length ? (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-navy">
                {job.reasons.slice(0, 2).map((reason) => (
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
      </Link>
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
