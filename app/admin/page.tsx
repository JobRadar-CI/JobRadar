import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";
import { ROLE_HINTS, ROLE_LABELS, canOpen } from "@/lib/admin/roles";

export const metadata: Metadata = { title: "Tableau de bord" };

const overviewSchema = z.object({
  users: z.number(),
  users_7d: z.number(),
  cvs: z.number(),
  applications: z.number(),
  active_passes: z.number(),
  revenue_30d_fcfa: z.number().nullable(),
  payments_failed_30d: z.number().nullable(),
  jobs_active: z.number(),
  jobs_suspicious: z.number(),
  jobs_to_review: z.number(),
  companies_to_verify: z.number(),
  messages_new: z.number(),
  agent_messages_7d: z.number(),
  signups_30d: z.array(z.object({ day: z.string(), count: z.number() })),
  ai_usage_30d: z
    .array(
      z.object({
        model: z.string(),
        calls: z.number(),
        input_tokens: z.number(),
        output_tokens: z.number(),
      }),
    )
    .nullable(),
});

const n = (v: number) => v.toLocaleString("fr-FR").replace(/\s/g, " ");

/** M10 · Key figures for every back-office role; money and AI costs for admins only. */
export default async function AdminHome() {
  const s = await requireStaff("dashboard");
  const { data: raw } = await s.db.rpc("admin_overview");
  const o = overviewSchema.safeParse(raw);

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Tableau de bord
        </h1>
        <p className="text-sm text-muted">
          Ton rôle :{" "}
          <strong className="text-navy">{ROLE_LABELS[s.role]}</strong> ·{" "}
          {ROLE_HINTS[s.role]}
        </p>
      </div>
      {!o.success ? (
        <p role="alert" className="text-danger">
          Les chiffres n’ont pas pu être chargés.
        </p>
      ) : (
        <>
          <section aria-labelledby="todo-title">
            <h2
              id="todo-title"
              className="mb-3 font-display text-xl font-bold text-navy"
            >
              À traiter
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Todo
                label="Offres de recruteurs à valider"
                count={o.data.jobs_to_review}
                href={canOpen(s.role, "jobs") ? "/admin/offres" : null}
              />
              <Todo
                label="Offres signalées"
                count={o.data.jobs_suspicious}
                href={canOpen(s.role, "jobs") ? "/admin/offres" : null}
              />
              <Todo
                label="Entreprises à vérifier"
                count={o.data.companies_to_verify}
                href={
                  canOpen(s.role, "companies") ? "/admin/entreprises" : null
                }
              />
              <Todo
                label="Messages non lus"
                count={o.data.messages_new}
                href={
                  canOpen(s.role, "messages")
                    ? "/admin/messages?statut=new"
                    : null
                }
              />
            </ul>
          </section>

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
            {o.data.revenue_30d_fcfa !== null ? (
              <Stat
                label="Encaissé (30 j)"
                value={`${n(o.data.revenue_30d_fcfa)} FCFA`}
                hint={`${n(o.data.payments_failed_30d ?? 0)} paiement(s) refusé(s)`}
              />
            ) : null}
            <Stat label="Offres en ligne" value={n(o.data.jobs_active)} />
            <Stat
              label="Messages à Radar (7 j)"
              value={n(o.data.agent_messages_7d)}
            />
          </section>

          <SignupsChart days={o.data.signups_30d} />

          {o.data.ai_usage_30d ? (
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
                      <th className="py-2 text-right font-semibold">
                        Réponses
                      </th>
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
                        <td className="py-2">{row.model}</td>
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
          ) : null}
        </>
      )}
    </>
  );
}

function Todo({
  label,
  count,
  href,
}: {
  label: string;
  count: number;
  href: string | null;
}) {
  const body = (
    <>
      <span className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {n(count)}
      </span>
      <span className="text-sm text-muted">{label}</span>
    </>
  );
  const cls = `flex min-h-20 flex-col justify-center rounded-card border bg-white p-4 ${
    count > 0 ? "border-warn" : "border-line"
  }`;
  return (
    <li>
      {href ? (
        <Link href={href} className={`${cls} hover:shadow-md`}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

/** Sign-ups per day, last 30 days: plain bars, with the figures for screen readers. */
function SignupsChart({ days }: { days: { day: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((t, d) => t + d.count, 0);
  const label = (d: string) =>
    new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  return (
    <Card>
      <h2 className="font-display text-xl font-bold text-navy">
        Inscriptions sur 30 jours
      </h2>
      <p className="text-sm text-muted">{n(total)} au total</p>
      <div
        aria-hidden="true"
        className="mt-4 flex h-32 items-end gap-[3px] border-b border-line"
      >
        {days.map((d) => (
          <div
            key={d.day}
            title={`${label(d.day)} : ${d.count}`}
            className="flex-1 rounded-t bg-mint-600"
            style={{
              height: `${(d.count / max) * 100}%`,
              minHeight: d.count ? 4 : 0,
            }}
          />
        ))}
      </div>
      {days.length ? (
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between text-xs text-muted"
        >
          <span>{label(days[0]!.day)}</span>
          <span>{label(days[days.length - 1]!.day)}</span>
        </div>
      ) : null}
      <table className="sr-only">
        <caption>Inscriptions par jour</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">{label(d.day)}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
