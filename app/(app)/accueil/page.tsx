import { ThemeButton } from "@/components/features/theme/ThemeSwitch";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lightbulb } from "lucide-react";
import { HowItWorks } from "@/components/features/home/HowItWorks";
import { JobRow } from "@/components/features/jobs/JobCard";
import { NotificationBell } from "@/components/features/notifications/NotificationBell";
import { CompletenessCard } from "@/components/features/profile/CompletenessCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Wordmark } from "@/components/ui/Logo";
import { userSession } from "@/lib/applications/queries";
import { dashboardHeadline } from "@/lib/matching/group";
import {
  ensureFreshMatches,
  getDashboard,
  type Dashboard,
} from "@/lib/matching/queries";
import { COMPLETE_ENOUGH } from "@/lib/profile/completeness";
import { unreadCount } from "@/lib/notifications/center";
import { getProfileOverview } from "@/lib/profile/queries";

export const metadata: Metadata = { title: "Accueil" };

/** Weekly goal shown on the dashboard (applications sent). */
const WEEKLY_GOAL = 5;

function nextAction(d: Dashboard): { text: string; href: string } {
  if (!d.hasCv) {
    return {
      text: "dépose ton CV : Radar te trouve des offres en 2 minutes.",
      href: "/onboarding/cv",
    };
  }
  const best = d.best[0];
  if (best?.score) {
    return {
      text: `regarde « ${best.title} »${best.company ? ` chez ${best.company}` : ""}, ${best.score}/100 pour toi.`,
      href: `/offres/${best.id}`,
    };
  }
  return {
    text: "complète ton profil pour recevoir de meilleures offres.",
    href: "/profil/recherche",
  };
}

export default async function DashboardPage() {
  await ensureFreshMatches();
  const [d, s] = await Promise.all([getDashboard(), userSession()]);
  if (!d || !s) redirect("/connexion?next=/accueil");
  const [{ completeness }, unread] = await Promise.all([
    getProfileOverview(s.db, s.userId, { avatar: false }),
    unreadCount(s.db, s.userId),
  ]);
  const action = nextAction(d);
  const progress = Math.min(1, d.applications / WEEKLY_GOAL);

  return (
    <div className="flex flex-col gap-5 px-4 pt-3">
      <header className="flex min-h-14 items-center justify-between border-b border-line pb-3 lg:justify-end lg:border-b-0 lg:pb-0">
        <div className="lg:hidden">
          <Wordmark size={34} />
        </div>
        <div className="flex items-center gap-1">
          <ThemeButton />
          <NotificationBell unread={unread} />
        </div>
      </header>

      <div>
        <p className="text-muted">
          Bonjour{d.firstName ? ` ${d.firstName}` : ""} 👋
        </p>
        <h1 className="font-display text-[26px] leading-tight font-extrabold text-navy">
          {dashboardHeadline(d.best.length, d.newListed)}
        </h1>
      </div>

      {completeness.percent < COMPLETE_ENOUGH ? (
        <CompletenessCard
          percent={completeness.percent}
          href={
            completeness.missing.find((m) => m.href === "/profil/recherche")
              ?.href ??
            completeness.missing[0]?.href ??
            "/profil/recherche"
          }
        />
      ) : null}

      {d.applications === 0 ? <HowItWorks /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="week-title"
          className="rounded-card bg-navy p-4 text-white"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="week-title" className="font-bold">
              Ta recherche cette semaine
            </h2>
            <span className="shrink-0 rounded-full bg-mint px-3 py-1 text-sm font-bold whitespace-nowrap text-navy">
              Objectif {WEEKLY_GOAL}
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-3 text-center">
            {[
              [
                d.applications,
                d.applications > 1 ? "candidatures" : "candidature",
              ],
              [d.interviews, d.interviews > 1 ? "entretiens" : "entretien"],
              [d.cvScore ?? "–", "score CV"],
            ].map(([value, label]) => (
              <div key={String(label)} className="flex flex-col-reverse">
                <dt className="text-sm text-white/75">{label}</dt>
                <dd className="font-display text-3xl font-extrabold tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div
            role="progressbar"
            aria-label="Candidatures envoyées cette semaine"
            aria-valuemin={0}
            aria-valuemax={WEEKLY_GOAL}
            aria-valuenow={Math.min(d.applications, WEEKLY_GOAL)}
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"
          >
            <div
              className="h-full origin-left rounded-full bg-mint transition-transform duration-700 ease-soft"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
        </section>

        <Link
          href={action.href}
          className="flex items-start gap-3 rounded-card border border-mint-200 bg-mint-100 p-4 text-navy transition-transform duration-150 ease-soft active:scale-[0.99]"
        >
          <Lightbulb
            aria-hidden="true"
            size={24}
            className="mt-0.5 shrink-0 text-[#9a5b00]"
          />
          <p>
            <strong>Prochaine action :</strong> {action.text}
          </p>
        </Link>
      </div>

      <section aria-labelledby="best-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2
            id="best-title"
            className="font-display text-xl font-bold text-navy"
          >
            Les meilleures du jour
          </h2>
          <Link
            href="/offres"
            className="inline-flex min-h-11 items-center font-semibold text-blue"
          >
            Tout voir
          </Link>
        </div>
        {d.best.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {d.best.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </ul>
        ) : d.hasCv ? (
          <EmptyState
            title="Pas encore d’offre pour toi"
            action={
              <ButtonLink href="/offres" variant="secondary">
                Voir toutes les offres
              </ButtonLink>
            }
          >
            Radar cherche de nouvelles offres plusieurs fois par jour. Reviens
            bientôt !
          </EmptyState>
        ) : (
          <EmptyState
            title="Pas encore d’offre ?"
            action={
              <ButtonLink href="/onboarding/cv">Déposer mon CV</ButtonLink>
            }
          >
            Dépose ton CV : Radar te propose chaque jour les offres qui te
            correspondent, avec un score expliqué.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
