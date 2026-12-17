import type { Metadata } from "next";
import { z } from "zod";
import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/guard";
import { ADMIN_NAV, ROLE_HINTS, ROLE_LABELS, canOpen } from "@/lib/admin/roles";
import { setSourceStatusAction } from "@/lib/admin/actions";

export const metadata: Metadata = { title: "Tableau de bord" };

const overviewSchema = z.object({
  users: z.number(),
  users_7d: z.number(),
  cvs: z.number(),
  applications: z.number(),
  active_passes: z.number(),
  revenue_30d_fcfa: z.number(),
  payments_failed_30d: z.number(),
  jobs_active: z.number(),
  jobs_suspicious: z.number(),
  agent_messages_7d: z.number(),
  ai_usage_30d: z.array(
    z.object({
      model: z.string(),
      calls: z.number(),
      input_tokens: z.number(),
      output_tokens: z.number(),
    }),
  ),
});

const n = (v: number) => v.toLocaleString("fr-FR").replace(/\s/g, " ");
const dateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Africa/Abidjan",
      })
    : "jamais";

export default async function AdminHome() {
  const s = await requireStaff("dashboard");
  if (s.role !== "admin") {
    const links = ADMIN_NAV.filter(
      (i) => i.section !== "dashboard" && canOpen(s.role, i.section),
    );
    return (
      <>
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Back-office
        </h1>
        <Card className="flex flex-col gap-3">
          <p className="text-navy">
            Ton rôle : <strong>{ROLE_LABELS[s.role]}</strong>.{" "}
            {ROLE_HINTS[s.role]}
          </p>
          <ul className="flex flex-wrap gap-2">
            {links.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold text-navy hover:bg-bg"
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </>
    );
  }
  const [{ data: raw }, { data: sources }] = await Promise.all([
    s.db.rpc("admin_overview"),
    s.db
      .from("job_sources")
      .select("id, name, kind, status, last_run_at, last_error")
      .order("name"),
  ]);
  const o = overviewSchema.safeParse(raw);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Tableau de bord
      </h1>
      {!o.success ? (
        <p role="alert" className="text-danger">
          Les chiffres n’ont pas pu être chargés.
        </p>
      ) : (
        <>
          <section
            aria-label="Chiffres clés"
            className="grid grid-cols-2 gap-3 md:grid-cols-4"
          >
            <Stat
              label="Utilisateurs"
              value={n(o.data.users)}
              hint={`+${n(o.data.users_7d)} en 7 jours`}
            />
            <Stat label="CV déposés" value={n(o.data.cvs)} />
            <Stat label="Candidatures" value={n(o.data.applications)} />
            <Stat label="Pass actifs" value={n(o.data.active_passes)} />
            <Stat
              label="Encaissé (30 j)"
              value={`${n(o.data.revenue_30d_fcfa)} FCFA`}
              hint={`${n(o.data.payments_failed_30d)} paiement(s) refusé(s)`}
            />
            <Stat label="Offres en ligne" value={n(o.data.jobs_active)} />
            <Stat
              label="Offres suspectes"
              value={n(o.data.jobs_suspicious)}
              hint="À vérifier dans Offres"
              warn={o.data.jobs_suspicious > 0}
            />
            <Stat
              label="Messages à Radar (7 j)"
              value={n(o.data.agent_messages_7d)}
            />
          </section>

          <Card>
            <h2 className="mb-3 font-display text-xl font-bold text-navy">
              Coûts IA (30 jours)
            </h2>
            {o.data.ai_usage_30d.length === 0 ? (
              <p className="text-muted">
                Aucun appel au modèle sur la période.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 font-semibold">Modèle</th>
                    <th className="py-2 text-right font-semibold">Réponses</th>
                    <th className="py-2 text-right font-semibold">
                      Jetons entrée
                    </th>
                    <th className="py-2 text-right font-semibold">
                      Jetons sortie
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {o.data.ai_usage_30d.map((row) => (
                    <tr
                      key={row.model}
                      className="border-t border-line text-navy"
                    >
                      <td className="py-2">
                        {row.model === "demo"
                          ? "demo (sans IA, gratuit)"
                          : row.model}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {n(row.calls)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {n(row.input_tokens)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {n(row.output_tokens)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

function Stat({
  label,
  value,
  hint,
  warn,
}: {
  label: string;
  value: string;
  hint?: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-card border bg-white p-4 ${warn ? "border-warn" : "border-line"}`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
