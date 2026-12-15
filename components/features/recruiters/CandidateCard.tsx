import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ScoreRing } from "@/components/ui/ScoreRing";
import type { Candidate } from "@/lib/recruiters/candidates";
import { STAGE_LABELS, STAGE_TONES } from "@/lib/recruiters/pipeline";

/** M5 · One candidate in the recruiter's lists, best match first. */
export function CandidateCard({
  c,
  showJob = true,
  showStage = true,
}: {
  c: Candidate;
  showJob?: boolean;
  showStage?: boolean;
}) {
  return (
    <Link href={`/recrutement/candidats/${c.id}`} className="block">
      <Card className="flex items-center gap-3 p-4 transition-shadow hover:shadow-md">
        {c.score !== null ? (
          <ScoreRing score={c.score} size={52} className="shrink-0" />
        ) : (
          <span
            className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-bg text-sm text-muted"
            title="Score indisponible"
          >
            —
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-bold text-navy">
            <span className="truncate">{c.name}</span>
            {!c.seenAt ? (
              <span
                className="size-2.5 shrink-0 rounded-full bg-blue"
                aria-label="Non vue"
              />
            ) : null}
          </p>
          <p className="truncate text-sm text-muted">
            {[c.headline, c.city].filter(Boolean).join(" · ")}
          </p>
          {showJob ? (
            <p className="truncate text-sm text-navy/80">{c.jobTitle}</p>
          ) : null}
        </div>
        {showStage ? (
          <Chip tone={STAGE_TONES[c.stage]}>{STAGE_LABELS[c.stage]}</Chip>
        ) : null}
      </Card>
    </Link>
  );
}
