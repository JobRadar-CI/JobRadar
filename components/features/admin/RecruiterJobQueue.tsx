import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  setAutoPublishAction,
  setRecruiterJobStatusAction,
} from "@/lib/admin/actions";
import type { requireStaff } from "@/lib/admin/guard";

type Db = Awaited<ReturnType<typeof requireStaff>>["db"];

/** M5 · Recruiter offers waiting for an admin, and the direct-publication switch. */
export async function RecruiterJobQueue({
  db,
  canSwitch,
}: {
  db: Db;
  canSwitch: boolean;
}) {
  const [{ data }, { data: setting }] = await Promise.all([
    db
      .from("jobs")
      .select(
        "id, title, city, contract_type, description, missions, scam_signals, submitted_at, company:companies(name, status)",
      )
      .eq("status", "submitted")
      .order("submitted_at", { ascending: true })
      .limit(50),
    db
      .from("app_settings")
      .select("value")
      .eq("key", "recruiter_auto_publish")
      .maybeSingle(),
  ]);
  const jobs = data ?? [];
  const auto = setting?.value === true;

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-navy">
            Offres de recruteurs à valider ({jobs.length})
          </h2>
          <p className="text-sm text-muted">
            Publication directe pour les entreprises vérifiées sans refus récent
            : <strong>{auto ? "activée" : "désactivée"}</strong>.
          </p>
        </div>
        {canSwitch ? (
          <form action={setAutoPublishAction}>
            <input type="hidden" name="on" value={auto ? "false" : "true"} />
            <SubmitButton pendingLabel="…" variant="secondary">
              {auto ? "Tout faire valider" : "Activer la publication directe"}
            </SubmitButton>
          </form>
        ) : null}
      </div>
      {!jobs.length ? (
        <p className="text-muted">Rien à valider pour le moment.</p>
      ) : (
        <ul className="flex flex-col">
          {jobs.map((job) => {
            const verified = job.company?.status === "verified";
            return (
              <li
                key={job.id}
                className="flex flex-col gap-3 border-t border-line py-4 first:border-t-0"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-navy">{job.title}</p>
                    <p className="text-sm text-muted">
                      {[job.company?.name, job.contract_type, job.city]
                        .filter(Boolean)
                        .join(" · ")}{" "}
                      · envoyée le{" "}
                      {job.submitted_at
                        ? new Date(job.submitted_at).toLocaleDateString("fr-FR")
                        : "?"}
                    </p>
                  </div>
                  <Chip tone={verified ? "mint" : "warn"}>
                    {verified ? "Entreprise vérifiée" : "Entreprise à vérifier"}
                  </Chip>
                </div>
                <details className="rounded-field bg-bg px-3 py-2">
                  <summary className="min-h-11 cursor-pointer content-center font-semibold text-navy">
                    Lire l’offre
                  </summary>
                  <p className="whitespace-pre-line text-sm text-navy/90">
                    {job.description}
                  </p>
                  {job.missions ? (
                    <p className="mt-2 whitespace-pre-line text-sm text-navy/90">
                      {job.missions}
                    </p>
                  ) : null}
                </details>
                <div className="flex flex-wrap items-end gap-3">
                  {verified ? (
                    <form action={setRecruiterJobStatusAction}>
                      <input type="hidden" name="jobId" value={job.id} />
                      <input type="hidden" name="status" value="published" />
                      <SubmitButton pendingLabel="…">Publier</SubmitButton>
                    </form>
                  ) : (
                    <p className="text-sm text-muted">
                      Vérifie d’abord l’entreprise (onglet Entreprises).
                    </p>
                  )}
                  <form
                    action={setRecruiterJobStatusAction}
                    className="flex flex-wrap items-end gap-2"
                  >
                    <input type="hidden" name="jobId" value={job.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <label className="flex flex-col gap-1 text-sm font-semibold text-navy">
                      Motif du refus
                      <input
                        name="reason"
                        maxLength={500}
                        placeholder="Ex. salaire irréaliste"
                        className="min-h-12 rounded-field border border-line bg-white px-3 text-base font-normal"
                      />
                    </label>
                    <SubmitButton pendingLabel="…" variant="secondary">
                      Refuser
                    </SubmitButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
