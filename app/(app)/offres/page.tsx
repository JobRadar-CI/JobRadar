import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { JobCard } from "@/components/features/jobs/JobCard";
import { OffersTabs } from "@/components/features/jobs/OffersTabs";
import { SavedFilters } from "@/components/features/jobs/SavedFilters";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  ensureFreshMatches,
  getOffers,
  getSavedFilters,
  type OfferFilters,
} from "@/lib/matching/queries";
import { userSession } from "@/lib/applications/queries";
import { checkQuota } from "@/lib/payments/billing";
import { PaywallSheet } from "@/components/features/billing/PaywallSheet";
import { cn } from "@/lib/ui/cn";
import { FilterSheet } from "@/components/features/jobs/FilterSheet";
import {
  parseOfferFilters,
  parseSort,
  sheetCount,
} from "@/lib/matching/offer-filters";
import { hasFilters } from "@/lib/matching/saved-filters";

export const metadata: Metadata = { title: "Offres" };

type Params = OfferFilters & { limite?: string; filtre?: string };

/** Quick filters (maquette 8). Each chip toggles one query parameter. */
const CHIPS: Array<{ label: string; key: keyof Params; value: string }> = [
  { label: "CDI", key: "contrat", value: "CDI" },
  { label: "Abidjan", key: "ville", value: "Abidjan" },
  { label: "Moins de 7 jours", key: "recent", value: "7j" },
  { label: "Stage", key: "contrat", value: "Stage" },
  { label: "Favoris", key: "favoris", value: "1" },
];

function hrefWith(
  params: Params,
  key: keyof Params,
  value: string | undefined,
) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, [key]: value }))
    if (v) next.set(k, v);
  const query = next.toString();
  return query ? `/offres?${query}` : "/offres";
}

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const raw = await searchParams;
  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  const params: Params = {
    q: str(raw.q),
    contrat: str(raw.contrat),
    ville: str(raw.ville),
    recent: str(raw.recent),
    salaire: str(raw.salaire),
    mode: str(raw.mode),
    niveau: str(raw.niveau),
    secteur: str(raw.secteur),
    suspectes: str(raw.suspectes),
    tri: str(raw.tri),
    favoris: str(raw.favoris),
  };
  const current = parseOfferFilters(params);
  const sort = parseSort(params.tri);
  await ensureFreshMatches();
  const [offers, saved] = await Promise.all([
    getOffers(params),
    getSavedFilters(),
  ]);
  if (!offers) redirect("/connexion?next=/offres");

  const byScore = sort === "pertinence" && offers.personalised;
  const filtered = hasFilters(current) || params.favoris === "1";

  // Free plan: the 10 best recommendations; search and filters still show every offer.
  let cap: number | null = null;
  if (byScore && !filtered) {
    const s = await userSession();
    if (s) cap = (await checkQuota(s.db, "matches_viewed", true)).limit;
  }
  const shown = cap !== null ? offers.jobs.slice(0, cap) : offers.jobs;
  const hidden = offers.jobs.length - shown.length;

  return (
    <div className="flex flex-col">
      {raw.limite === "offres" ? (
        <PaywallSheet context="offres" depuis="/offres" />
      ) : null}
      <div className="sticky top-[env(safe-area-inset-top)] z-10 flex flex-col gap-3 border-b border-line bg-bg/95 px-4 pt-4 pb-3 backdrop-blur">
        <h1 className="sr-only">Offres d’emploi</h1>
        <OffersTabs current="catalogue" />
        <form action="/offres" role="search" className="relative">
          {Object.entries(params).map(([k, v]) =>
            k !== "q" && v ? (
              <input key={k} type="hidden" name={k} value={v} />
            ) : null,
          )}
          <Search
            aria-hidden="true"
            size={20}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
          />
          <label htmlFor="offres-q" className="sr-only">
            Rechercher un métier, une entreprise, une ville
          </label>
          <input
            id="offres-q"
            name="q"
            type="search"
            defaultValue={params.q}
            maxLength={100}
            placeholder="Métier, entreprise, ville…"
            enterKeyHint="search"
            className="min-h-13 w-full rounded-full border border-line bg-white pr-4 pl-12 text-base text-navy placeholder:text-muted focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
          />
        </form>
        <nav
          aria-label="Filtres rapides"
          className="-mx-4 overflow-x-auto px-4"
        >
          <ul className="flex gap-2 whitespace-nowrap">
            <li>
              <FilterSheet
                current={current}
                sort={sort}
                activeCount={sheetCount(current)}
              />
            </li>
            <li>
              <FilterChip
                href={hrefWith(params, "tri", byScore ? "recent" : undefined)}
                active={byScore}
                label="Pour toi"
              />
            </li>
            {CHIPS.map((chip) => {
              const active = params[chip.key] === chip.value;
              return (
                <li key={chip.label}>
                  <FilterChip
                    href={hrefWith(
                      params,
                      chip.key,
                      active ? undefined : chip.value,
                    )}
                    active={active}
                    label={chip.label}
                  />
                </li>
              );
            })}
          </ul>
        </nav>
        {saved ? (
          <SavedFilters
            saved={saved.filters}
            current={current}
            max={saved.max}
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-3 px-4 pt-3">
        {raw.filtre === "enregistre" ? (
          <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
            Filtre enregistré. Retrouve-le en un tap dans « Mes filtres ».
          </p>
        ) : null}
        {raw.filtre === "alerte" ? (
          <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
            Alerte créée. Radar te prévient quand de nouvelles offres arrivent.{" "}
            <Link
              href="/profil/alertes"
              className="font-semibold text-blue underline"
            >
              Gérer mes alertes
            </Link>
          </p>
        ) : null}
        <p className="text-sm text-muted" aria-live="polite">
          {hidden > 0 ? `${shown.length} sur ` : ""}
          {offers.total} offre{offers.total > 1 ? "s" : ""}
          {byScore
            ? " · triées par correspondance"
            : sort === "salaire"
              ? " · les mieux payées d’abord"
              : " · les plus récentes d’abord"}
        </p>

        {shown.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {shown.map((job, i) => (
              <JobCard
                key={job.id}
                job={job}
                index={i}
                dismissible={params.favoris !== "1"}
              />
            ))}
          </ul>
        ) : filtered ? (
          <EmptyState
            title="Aucune offre avec ces filtres"
            action={
              <ButtonLink href="/offres" variant="secondary">
                Voir toutes les offres
              </ButtonLink>
            }
          >
            {params.favoris
              ? "Touche le cœur d’une offre pour la garder ici."
              : "Essaie un autre mot ou retire un filtre."}
          </EmptyState>
        ) : (
          <EmptyState
            title="Pas encore d’offre ?"
            action={
              <ButtonLink href="/onboarding/cv">
                Compléter mon profil
              </ButtonLink>
            }
          >
            Radar cherche de nouvelles offres plusieurs fois par jour. Complète
            ton profil pour recevoir les meilleures.
          </EmptyState>
        )}

        {hidden > 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-card border border-mint-200 bg-mint-100 p-4 text-navy">
            <p>
              <strong>
                Voilà tes {shown.length} meilleures offres de la semaine.
              </strong>{" "}
              Avec un pass, Radar te montre les {hidden} autres classées pour
              toi. Tu peux aussi les trouver avec la recherche et les filtres.
            </p>
            <ButtonLink
              href={hrefWith(params, "limite", "offres")}
              variant="secondary"
            >
              Voir les {hidden} autres
            </ButtonLink>
          </div>
        ) : null}

        {!offers.personalised && offers.jobs.length ? (
          <p className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy">
            <strong>Pour voir ton score sur chaque offre</strong>, dépose ton CV
            :{" "}
            <Link
              href="/onboarding/cv"
              className="font-semibold text-blue underline"
            >
              commencer
            </Link>
            .
          </p>
        ) : null}
      </div>
    </div>
  );
}

function FilterChip({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors duration-150",
        active
          ? "border-navy bg-navy text-white"
          : "border-line bg-white text-navy hover:border-navy",
      )}
    >
      {label}
    </Link>
  );
}
