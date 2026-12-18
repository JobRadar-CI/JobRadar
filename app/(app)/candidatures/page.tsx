import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApplicationCard } from "@/components/features/applications/ApplicationCard";
import { FlashToast } from "@/components/features/applications/FlashToast";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  APPLICATION_COLUMNS,
  APPLICATION_FILTERS,
  columnOf,
  type ApplicationFilter,
} from "@/lib/applications/display";
import { listApplications } from "@/lib/applications/queries";
import { cn } from "@/lib/ui/cn";

export const metadata: Metadata = { title: "Candidatures" };

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; ok?: string; vue?: string }>;
}) {
  const params = await searchParams;
  const all = await listApplications();
  if (!all) redirect("/connexion?next=/candidatures");
  const filter =
    APPLICATION_FILTERS.find((f) => f.key === params.filtre) ??
    APPLICATION_FILTERS[0];
  const count = (key: ApplicationFilter) => {
    const f = APPLICATION_FILTERS.find((x) => x.key === key)!;
    return f.statuses
      ? all.filter((a) => (f.statuses as readonly string[]).includes(a.status))
          .length
      : all.length;
  };
  const shown = filter.statuses
    ? all.filter((a) =>
        (filter.statuses as readonly string[]).includes(a.status),
      )
    : all;

  // Computers show columns by default (M12); phones keep the filtered list.
  const asList = params.vue === "liste";

  return (
    <div
      data-wide={asList ? undefined : ""}
      className="flex flex-col gap-4 px-4 pt-4 lg:px-6"
    >
      {params.ok === "envoyee" ? (
        <FlashToast message="C’est noté ! Je te rappelle de relancer dans 5 jours." />
      ) : null}
      <h1 className="font-display text-[28px] leading-tight font-extrabold text-navy">
        Mes candidatures
      </h1>
      <Link
        href="/candidatures/entretien"
        className="flex min-h-14 items-center gap-3 rounded-card border border-mint-200 bg-mint-100 px-4 py-2 text-navy"
      >
        <span className="flex flex-1 flex-col">
          <span className="font-semibold">Préparer un entretien</span>
          <span className="text-sm text-muted">
            Questions par métier, conseils et avis de Radar
          </span>
        </span>
        <span aria-hidden="true" className="font-semibold text-mint-600">
          →
        </span>
      </Link>

      {all.length ? (
        <>
          <nav
            aria-label="Affichage"
            className="hidden items-center gap-2 lg:flex"
          >
            {[
              { vue: "colonnes", label: "Colonnes", href: "/candidatures" },
              { vue: "liste", label: "Liste", href: "/candidatures?vue=liste" },
            ].map((v) => {
              const active = (v.vue === "liste") === asList;
              return (
                <Link
                  key={v.vue}
                  href={v.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold",
                    active
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-white text-navy hover:border-navy",
                  )}
                >
                  {v.label}
                </Link>
              );
            })}
          </nav>
          {!asList ? (
            <div className="hidden gap-4 lg:grid lg:grid-cols-4">
              {APPLICATION_COLUMNS.map((col) => {
                const items = all.filter(
                  (a) => columnOf(a.status).key === col.key,
                );
                return (
                  <section
                    key={col.key}
                    aria-labelledby={`col-${col.key}`}
                    className="flex min-w-0 flex-col gap-3 rounded-card bg-white/60 p-3 ring-1 ring-line"
                  >
                    <h2
                      id={`col-${col.key}`}
                      className="flex items-center justify-between px-1 font-display text-base font-bold text-navy"
                    >
                      {col.label}
                      <span className="rounded-full bg-bg px-2 text-sm tabular-nums text-muted">
                        {items.length}
                      </span>
                    </h2>
                    {items.length ? (
                      <ul className="flex flex-col gap-3">
                        {items.map((app, i) => (
                          <ApplicationCard
                            key={app.id}
                            app={app}
                            index={i}
                            titleAs="h3"
                          />
                        ))}
                      </ul>
                    ) : (
                      <p className="px-1 py-6 text-center text-sm text-muted">
                        Rien ici pour l’instant.
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          ) : null}
          <div className={cn("flex flex-col gap-4", !asList && "lg:hidden")}>
            <nav
              aria-label="Filtrer les candidatures"
              className="-mx-4 overflow-x-auto px-4"
            >
              <ul className="flex gap-2 pb-1">
                {APPLICATION_FILTERS.map((f) => {
                  const active = f.key === filter.key;
                  return (
                    <li key={f.key}>
                      <Link
                        href={
                          f.key === "toutes"
                            ? "/candidatures"
                            : `/candidatures?filtre=${f.key}`
                        }
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap",
                          active
                            ? "border-navy bg-navy text-white"
                            : "border-line bg-white text-navy hover:border-navy",
                        )}
                      >
                        {f.label} {count(f.key)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            {shown.length ? (
              <ul className="grid gap-3 lg:grid-cols-2">
                {shown.map((app, i) => (
                  <ApplicationCard key={app.id} app={app} index={i} />
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-muted">
                Aucune candidature dans ce filtre.
              </p>
            )}
          </div>
        </>
      ) : (
        <EmptyState
          title="Aucune candidature pour l’instant"
          action={<ButtonLink href="/offres">Voir les offres</ButtonLink>}
        >
          Ouvre une offre et touche « Préparer ma candidature » : Radar adapte
          ton CV et écrit ta lettre. Ta candidature apparaîtra ici.
        </EmptyState>
      )}
    </div>
  );
}
