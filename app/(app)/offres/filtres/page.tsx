import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { FilterRow } from "@/components/features/jobs/FilterRow";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getSavedFilters } from "@/lib/matching/queries";

export const metadata: Metadata = { title: "Mes filtres" };

export default async function SavedFiltersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const [data, { ok }] = await Promise.all([getSavedFilters(), searchParams]);
  if (!data) redirect("/connexion?next=/offres/filtres");
  const { filters, max } = data;
  return (
    <>
      <ScreenHeader title="Mes filtres" backHref="/offres" />
      <div className="flex flex-col gap-4 px-4 pt-4">
        {ok === "renomme" || ok === "supprime" ? (
          <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
            {ok === "renomme" ? "Filtre renommé." : "Filtre supprimé."}
          </p>
        ) : null}
        {filters.length ? (
          <>
            <p className="text-muted">
              {max !== null
                ? `${filters.length} sur ${max} filtres enregistrés.`
                : `${filters.length} filtres enregistrés.`}{" "}
              Touche un filtre pour voir ses offres.
            </p>
            <ul className="flex flex-col gap-3">
              {filters.map((f) => (
                <FilterRow key={f.id} filter={f} />
              ))}
            </ul>
            {max !== null && filters.length >= max ? (
              <p className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy">
                Tu as atteint la limite de {max} filtres.{" "}
                <Link
                  href="/profil/abonnement"
                  className="font-semibold text-blue underline"
                >
                  Avec un pass
                </Link>
                , garde-en jusqu’à 30.
              </p>
            ) : null}
          </>
        ) : (
          <EmptyState
            title="Aucun filtre enregistré"
            action={<ButtonLink href="/offres">Chercher des offres</ButtonLink>}
          >
            Choisis un métier, une ville ou un contrat dans Offres, puis touche
            « Enregistrer ce filtre ».
          </EmptyState>
        )}
      </div>
    </>
  );
}
