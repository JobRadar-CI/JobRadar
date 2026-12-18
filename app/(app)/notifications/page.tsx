import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  BellRing,
  Briefcase,
  CalendarDays,
  Clock,
  Eye,
  MessageCircle,
  Search,
  type LucideIcon,
} from "lucide-react";
import { AppBadge } from "@/components/features/pwa/AppBadge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { userSession } from "@/lib/applications/queries";
import { groupByDay, listNotifications } from "@/lib/notifications/center";
import { markAllReadAction } from "@/lib/notifications/center-actions";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const ICONS: Record<string, LucideIcon> = {
  new_job: Briefcase,
  reminder: BellRing,
  recruiter_message: MessageCircle,
  pass_expiry: Clock,
  cv_viewed: Eye,
  weekly_digest: CalendarDays,
  alert: Search,
};

const time = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Abidjan",
});

/** Notification centre (M6): grouped by day, unread first in each day's order. */
export default async function NotificationsPage() {
  const s = await userSession();
  if (!s) redirect("/connexion?next=/notifications");
  const items = await listNotifications(s.db, s.userId);
  const unread = items.filter((n) => !n.readAt).length;
  const groups = groupByDay(items);

  return (
    <div className="flex flex-col gap-5 px-4 pt-3 pb-6">
      <AppBadge count={unread} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] leading-tight font-extrabold text-navy">
            Notifications
          </h1>
          <p className="text-muted">
            {unread
              ? `${unread} non lue${unread > 1 ? "s" : ""}`
              : "Tout est lu"}
          </p>
        </div>
        {unread ? (
          <form action={markAllReadAction}>
            <Button type="submit" variant="secondary">
              Tout marquer comme lu
            </Button>
          </form>
        ) : null}
      </header>

      {groups.length === 0 ? (
        <EmptyState
          title="Aucune notification pour l’instant"
          action={
            <ButtonLink href="/offres" variant="secondary">
              Voir les offres
            </ButtonLink>
          }
        >
          Tu verras ici les nouvelles offres à plus de 90, les relances à faire,
          les messages des recruteurs et la fin de ton pass.
        </EmptyState>
      ) : (
        groups.map((group) => (
          <section key={group.label} aria-labelledby={`jour-${group.label}`}>
            <h2
              id={`jour-${group.label}`}
              className="mb-2 text-sm font-bold tracking-wide text-muted uppercase"
            >
              {group.label}
            </h2>
            <ul className="flex flex-col gap-2">
              {group.items.map((n) => {
                const Icon = ICONS[n.kind] ?? BellRing;
                const isUnread = !n.readAt;
                return (
                  <li key={n.id}>
                    {/* Plain anchor: no prefetch, so only a real tap marks it read. */}
                    <a
                      href={`/notifications/${n.id}`}
                      className={`flex min-h-11 items-start gap-3 rounded-[18px] border p-3 transition-transform duration-150 ease-soft active:scale-[0.99] ${
                        isUnread
                          ? "border-mint-200 bg-mint-100/60"
                          : "border-line bg-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-navy ring-1 ring-line"
                      >
                        <Icon size={20} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={`text-navy ${isUnread ? "font-bold" : "font-semibold"}`}
                          >
                            {isUnread ? (
                              <span className="sr-only">Non lue : </span>
                            ) : null}
                            {n.title}
                          </span>
                          <span className="shrink-0 text-sm text-muted">
                            {time.format(new Date(n.createdAt))}
                          </span>
                        </span>
                        {n.body ? (
                          <span className="mt-0.5 line-clamp-2 text-muted">
                            {n.body}
                          </span>
                        ) : null}
                      </span>
                      {isUnread ? (
                        <span
                          aria-hidden="true"
                          className="mt-2 size-2.5 shrink-0 rounded-full bg-blue"
                        />
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
