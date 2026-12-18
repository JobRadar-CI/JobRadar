import type { Metadata } from "next";
import { z } from "zod";
import { Card } from "@/components/ui/Card";
import { setSourceStatusAction } from "@/lib/admin/actions";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Système" };

const systemSchema = z.object({
  crons: z.array(
    z.object({
      name: z.string(),
      schedule: z.string(),
      active: z.boolean(),
      last_status: z.string().nullable(),
      last_start: z.string().nullable(),
      last_message: z.string().nullable(),
    }),
  ),
  storage: z.array(
    z.object({ bucket: z.string(), files: z.number(), bytes: z.number() }),
  ),
});

const dateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Africa/Abidjan",
      })
    : "jamais";

const size = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} Ko`
    : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;

const CRON_LABELS: Record<string, string> = {
  "jobs-pipeline": "Collecte des offres",
  "matches-nightly": "Calcul des correspondances",
  notifications: "Alertes et rappels",
};

/** M10 · System status: scheduled tasks, storage, job sources (admins only). */
export default async function AdminSystem() {
  const s = await requireStaff("system");
  const [{ data: raw }, { data: sources }] = await Promise.all([
    s.db.rpc("admin_system"),
    s.db
      .from("job_sources")
      .select("id, name, kind, status, last_run_at, last_error")
      .order("name"),
  ]);
  const sys = systemSchema.safeParse(raw);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Système
      </h1>
      {!sys.success ? (
        <p role="alert" className="text-danger">
          L’état du système n’a pas pu être lu.
        </p>
      ) : (
        <>
          <Card className="overflow-x-auto">
            <h2 className="mb-3 font-display text-xl font-bold text-navy">
              Tâches planifiées
            </h2>
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 font-semibold">Tâche</th>
                  <th className="py-2 font-semibold">Fréquence</th>
                  <th className="py-2 font-semibold">Dernier passage</th>
                  <th className="py-2 font-semibold">Résultat</th>
                </tr>
              </thead>
              <tbody>
                {sys.data.crons.map((c) => {
                  const failed = c.last_status === "failed";
                  return (
                    <tr
                      key={c.name}
                      className="border-t border-line align-top text-navy"
                    >
                      <td className="py-2">
                        {CRON_LABELS[c.name] ?? c.name}
                        <span className="block font-mono text-xs text-muted">
                          {c.name}
                          {c.active ? "" : " · désactivée"}
                        </span>
                      </td>
                      <td className="py-2 font-mono text-xs">{c.schedule}</td>
                      <td className="py-2 whitespace-nowrap">
                        {dateTime(c.last_start)}
                      </td>
                      <td className="py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            failed
                              ? "bg-danger-50 text-danger"
                              : c.last_status === "succeeded"
                                ? "bg-mint-100 text-mint-700"
                                : "bg-bg text-muted"
                          }`}
                        >
                          {failed
                            ? "Échec"
                            : c.last_status === "succeeded"
                              ? "OK"
                              : (c.last_status ?? "—")}
                        </span>
                        {failed && c.last_message ? (
                          <span className="mt-1 block text-xs text-muted">
                            {c.last_message}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-xl font-bold text-navy">
              Stockage
            </h2>
            {sys.data.storage.length ? (
              <ul className="grid gap-3 sm:grid-cols-3">
                {sys.data.storage.map((b) => (
                  <li
                    key={b.bucket}
                    className="rounded-card border border-line p-4"
                  >
                    <p className="font-bold text-navy">{b.bucket}</p>
                    <p className="text-sm text-muted">
                      {b.files} fichier(s) · {size(b.bytes)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Aucun fichier.</p>
            )}
          </Card>
        </>
      )}

      <Card>
        <h2 className="mb-3 font-display text-xl font-bold text-navy">
          Sources d’offres
        </h2>
        {!sources?.length ? (
          <p className="text-muted">Aucune source pour le moment.</p>
        ) : (
          <ul className="flex flex-col">
            {sources.map((src) => (
              <li
                key={src.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0"
              >
                <div>
                  <p className="font-bold text-navy">
                    {src.name}{" "}
                    <span
                      className={
                        src.status === "active"
                          ? "text-sm text-mint-700"
                          : src.status === "error"
                            ? "text-sm text-danger"
                            : "text-sm text-muted"
                      }
                    >
                      (
                      {src.status === "active"
                        ? "active"
                        : src.status === "error"
                          ? "en erreur"
                          : "en pause"}
                      )
                    </span>
                  </p>
                  <p className="text-sm text-muted">
                    Dernière collecte : {dateTime(src.last_run_at)}
                    {src.last_error ? ` · ${src.last_error.slice(0, 120)}` : ""}
                  </p>
                </div>
                {src.kind === "api" ? (
                  <form action={setSourceStatusAction}>
                    <input type="hidden" name="sourceId" value={src.id} />
                    <input
                      type="hidden"
                      name="status"
                      value={src.status === "paused" ? "active" : "paused"}
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-full border-2 border-navy px-4 text-sm font-bold text-navy"
                    >
                      {src.status === "paused" ? "Relancer" : "Mettre en pause"}
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
