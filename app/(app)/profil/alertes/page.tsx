import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScreenHeader } from "@/components/features/auth/ScreenHeader";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { emailSender } from "@/lib/notifications/email";
import { getSavedFilters } from "@/lib/matching/queries";
import {
  ALERT_FREQUENCIES,
  filterLabel,
  filtersHref,
} from "@/lib/matching/saved-filters";
import { updateAlert } from "@/lib/matching/saved-filters-actions";

export const metadata: Metadata = { title: "Mes alertes" };
export const dynamic = "force-dynamic";

/** M6 · Saved searches as alerts: frequency and channels, one form per search. */
export default async function AlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const [data, { ok }] = await Promise.all([getSavedFilters(), searchParams]);
  if (!data) redirect("/connexion?next=/profil/alertes");
  const emailReady = emailSender() !== null;

  return (
    <>
      <ScreenHeader title="Mes alertes" backHref="/profil" />
      <div className="flex flex-col gap-4 px-4 pt-5 pb-8">
        {ok === "1" ? (
          <p role="status" className="rounded-card bg-mint-100 p-3 text-navy">
            Alerte mise à jour.
          </p>
        ) : ok === "erreur" ? (
          <p role="alert" className="rounded-card bg-danger-50 p-3 text-navy">
            Ça n’a pas marché. Réessaie.
          </p>
        ) : null}
        <p className="text-muted">
          Chaque recherche enregistrée peut t’envoyer une alerte quand de
          nouvelles offres arrivent. Radar vérifie chaque heure, de 7 h à 20 h.
        </p>

        {data.filters.length ? (
          <ul className="flex flex-col gap-3">
            {data.filters.map((f) => (
              <li
                key={f.id}
                className="flex flex-col gap-3 rounded-card border border-line bg-white p-4"
              >
                <div>
                  <h2 className="font-display text-lg font-bold text-navy">
                    {f.name}
                  </h2>
                  <p className="text-sm text-muted">{filterLabel(f.filters)}</p>
                  <Link
                    href={filtersHref(f.filters)}
                    className="inline-flex min-h-11 items-center text-[15px] font-semibold text-blue"
                  >
                    Voir les offres
                  </Link>
                </div>
                <form action={updateAlert} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={f.id} />
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-semibold text-navy">
                      Fréquence
                    </span>
                    <select
                      name="alerte"
                      defaultValue={f.alertFrequency}
                      className="min-h-12 w-full rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
                    >
                      {Object.entries(ALERT_FREQUENCIES).map(([v, text]) => (
                        <option key={v} value={v}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </label>
                  <fieldset className="flex flex-col gap-1">
                    <legend className="mb-1 text-sm font-semibold text-navy">
                      Par
                    </legend>
                    <label className="flex min-h-11 items-center gap-3 text-navy">
                      <input
                        type="checkbox"
                        name="push"
                        defaultChecked={f.alertPush}
                        className="size-5 accent-navy"
                      />
                      Notification sur le téléphone
                    </label>
                    <label className="flex min-h-11 items-center gap-3 text-navy">
                      <input
                        type="checkbox"
                        name="email"
                        defaultChecked={f.alertEmail}
                        disabled={!emailReady}
                        className="size-5 accent-navy"
                      />
                      E-mail
                      {emailReady ? null : (
                        <span className="text-sm text-muted">(bientôt)</span>
                      )}
                    </label>
                  </fieldset>
                  <SubmitButton
                    variant="secondary"
                    pendingLabel="Enregistrement…"
                    className="self-start"
                  >
                    Enregistrer
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Aucune alerte pour l’instant"
            action={<ButtonLink href="/offres">Chercher des offres</ButtonLink>}
          >
            Dans Offres, choisis tes filtres puis touche « Enregistrer ce filtre
            ou créer une alerte ».
          </EmptyState>
        )}
        <p className="text-sm text-muted">
          Les notifications du téléphone se règlent dans{" "}
          <Link href="/profil/notifications" className="text-blue underline">
            Profil › Notifications
          </Link>
          .
        </p>
      </div>
    </>
  );
}
