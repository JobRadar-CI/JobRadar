import type { Metadata } from "next";
import Link from "next/link";
import { ManualJobForm } from "@/components/features/admin/ManualJobForm";
import { RecruiterJobQueue } from "@/components/features/admin/RecruiterJobQueue";
import { Card } from "@/components/ui/Card";
import { hideJobAction, markJobSafeAction } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Offres" };

const DONE: Record<string, string> = {
  sure: "Offre marquée comme sûre.",
  retiree: "Offre retirée du catalogue.",
  creee: "Offre publiée.",
  "creee-suspecte":
    "Offre enregistrée, mais elle ressemble à une arnaque : elle reste marquée « suspecte » tant que tu ne la valides pas ci-dessous.",
  publiee: "Offre de recruteur publiée.",
  refusee: "Offre de recruteur refusée. Le recruteur voit le motif.",
  motif: "Indique un motif pour refuser une offre.",
  "non-verifiee": "Vérifie d’abord l’entreprise de cette offre.",
  frais:
    "Cette offre demande des frais aux candidats : elle ne peut pas être publiée.",
  "auto-on": "Publication directe activée pour les entreprises vérifiées.",
  "auto-off":
    "Publication directe désactivée : toutes les offres passent par la validation.",
  "0": "L’action n’a pas marché. Réessaie.",
};

/** Moderation of suspicious offers and manual publication (CLAUDE.md §10). */
export default async function AdminOffers({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const s = await requireStaff("jobs");
  const isAdmin = s.role === "admin";
  const { ok } = await searchParams;
  const { data: flagged } = await s.db
    .from("jobs")
    .select("id, title, company, city, scam_signals, trust_score, published_at")
    .eq("is_suspicious", true)
    .gt("expires_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(50);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">Offres</h1>
      {ok && DONE[ok] ? (
        <p
          role="status"
          className="rounded-card border border-mint-200 bg-mint-100 p-4 text-navy"
        >
          {DONE[ok]}
        </p>
      ) : null}

      <RecruiterJobQueue db={s.db} canSwitch={isAdmin} />

      <Card>
        <h2 className="mb-1 font-display text-xl font-bold text-navy">
          Offres signalées ({flagged?.length ?? 0})
        </h2>
        <p className="mb-3 text-sm text-muted">
          Elles restent visibles avec la mention « Suspecte » et on ne peut pas
          y préparer de candidature. Vérifie-les puis marque-les sûres ou
          retire-les.
        </p>
        {!flagged?.length ? (
          <p className="text-muted">Rien à vérifier pour le moment.</p>
        ) : (
          <ul className="flex flex-col">
            {flagged.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-start justify-between gap-3 border-t border-line py-3 first:border-t-0"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/offres/${job.id}`}
                    className="font-bold text-navy underline"
                  >
                    {job.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {[job.company, job.city].filter(Boolean).join(" · ")} ·
                    confiance {job.trust_score ?? "?"}/100
                  </p>
                  {job.scam_signals.length ? (
                    <p className="text-sm text-danger">
                      {job.scam_signals.join(" · ")}
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <form action={markJobSafeAction}>
                    <input type="hidden" name="jobId" value={job.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-full border-2 border-navy px-4 text-sm font-bold text-navy"
                    >
                      Elle est sûre
                    </button>
                  </form>
                  <form action={hideJobAction}>
                    <input type="hidden" name="jobId" value={job.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-full bg-danger px-4 text-sm font-bold text-white"
                    >
                      Retirer
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {isAdmin ? (
        <Card>
          <h2 className="mb-3 font-display text-xl font-bold text-navy">
            Publier une offre
          </h2>
          <ManualJobForm />
        </Card>
      ) : null}
    </>
  );
}
