"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { CompanyBadge } from "@/components/features/jobs/CompanyBadge";
import { buttonClasses } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { setApplicationStatusAction } from "@/lib/applications/actions";
import {
  daysAgoLabel,
  needsFollowUp,
  reminderFor,
  statusChip,
  STATUS_CHOICES,
} from "@/lib/applications/display";
import type { ApplicationSummary } from "@/lib/applications/queries";
import type { ApplicationStatus } from "@/lib/applications/schema";
import { shortCity } from "@/lib/jobs/display";

function subtitle(app: ApplicationSummary): string {
  const where = app.job?.company ?? shortCity(app.job?.city ?? null) ?? "";
  const when =
    app.status === "prepared"
      ? `préparée ${daysAgoLabel(app.createdAt)}`
      : app.status === "sent" || app.status === "followed_up"
        ? `envoyée ${daysAgoLabel(app.sentAt ?? app.statusChangedAt)}`
        : app.status === "interview"
          ? `entretien noté ${daysAgoLabel(app.statusChangedAt)}`
          : `réponse reçue ${daysAgoLabel(app.statusChangedAt)}`;
  return [where, when].filter(Boolean).join(" · ");
}

/** One application (maquette 11) with its next action and an instant status change. */
export function ApplicationCard({
  app,
  index,
  titleAs = "h2",
}: {
  app: ApplicationSummary;
  index: number;
  /** h3 inside the computer columns, which have their own h2 (M12). */
  titleAs?: "h2" | "h3";
}) {
  const Title = titleAs;
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useOptimistic({
    status: app.status,
    nextReminderAt: app.nextReminderAt,
  });
  const chip = statusChip({
    ...state,
    channel: app.channel,
    recruiterStage: app.recruiterStage,
    recruiterSeenAt: app.recruiterSeenAt,
  });
  const href = `/candidatures/${app.id}/preparer`;

  const change = (status: ApplicationStatus) =>
    startTransition(async () => {
      setState({ status, nextReminderAt: reminderFor(status) });
      const result = await setApplicationStatusAction(app.id, status);
      if (!result.ok) toast(result.message, "error");
      else toast("Candidature mise à jour");
    });

  let action: {
    href: string;
    label: string;
    variant: "primary" | "accent";
  } | null = null;
  if (needsFollowUp(state)) {
    action = {
      href: `/radar?sujet=relance&candidature=${app.id}`,
      label: "Relancer avec Radar",
      variant: "primary",
    };
  } else if (state.status === "interview") {
    action = {
      href: `/radar?sujet=entretien&candidature=${app.id}`,
      label: "S’entraîner à l’entretien",
      variant: "accent",
    };
  } else if (state.status === "prepared") {
    action = { href, label: "Finir et envoyer", variant: "primary" };
  }

  return (
    <li
      className="min-w-0 animate-rise"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <article className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
        <div className="flex items-start gap-3">
          <CompanyBadge company={app.job?.company ?? null} />
          <div className="min-w-0 flex-1">
            <Title className="font-display text-lg leading-snug font-bold text-navy">
              <Link href={href} className="hover:underline">
                {app.job?.title ?? "Offre retirée"}
              </Link>
            </Title>
            <p className="text-sm text-muted">{subtitle(app)}</p>
          </div>
          <Chip tone={chip.tone} className="shrink-0">
            {chip.label}
          </Chip>
        </div>
        {state.status === "rejected" ? (
          <p className="text-sm text-muted">
            Pas cette fois. Chaque réponse t’approche du bon poste : regarde tes
            nouvelles offres.
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {action ? (
            <Link
              href={action.href}
              className={buttonClasses(action.variant, "compact")}
            >
              {action.label}
            </Link>
          ) : null}
          <label className="relative inline-flex min-h-11 items-center">
            <span className="sr-only">
              Mettre à jour la candidature {app.job?.title}
            </span>
            <select
              aria-label={`Mettre à jour la candidature ${app.job?.title ?? ""}`.trim()}
              value=""
              disabled={pending}
              onChange={(e) => {
                const value = e.target.value as ApplicationStatus;
                if (value) change(value);
              }}
              className="min-h-11 appearance-none rounded-full border border-line bg-white py-2 pr-9 pl-4 text-sm font-semibold text-navy hover:border-navy disabled:opacity-50"
            >
              <option value="">Mettre à jour</option>
              {STATUS_CHOICES.filter((c) => c.status !== state.status).map(
                (c) => (
                  <option key={c.status} value={c.status}>
                    {c.label}
                  </option>
                ),
              )}
            </select>
            <ChevronDown
              aria-hidden="true"
              size={16}
              className="pointer-events-none absolute right-3 text-navy"
            />
          </label>
        </div>
      </article>
    </li>
  );
}
