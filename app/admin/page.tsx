import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { CountUp, DayChart } from "@/components/features/admin/charts";
import { requireStaff } from "@/lib/admin/guard";
import { PERIODS, resolvePeriod, trend } from "@/lib/admin/period";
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

const totals = z.object({
  signups: z.number(),
  applications: z.number(),
  jobs: z.number(),
  revenue: z.number().nullable(),
});
const dashboardSchema = z.object({
  series: z.array(totals.extend({ day: z.string() })),
  previous: totals,
  payments: z
    .array(
      z.object({
        created_at: z.string(),
        amount_fcfa: z.number(),
        operator: z.string().nullable(),
        status: z.string(),
        full_name: z.string().nullable(),
      }),
    )
    .nullable(),
  clients: z
    .array(
      z.object({
        created_at: z.string(),
        full_name: z.string().nullable(),
        city: z.string().nullable(),
        role: z.string(),
      }),
    )
    .nullable(),
  sources: z.array(
    z.object({
      name: z.string(),
      status: z.string(),
      last_run_at: z.string().nullable(),
      last_error: z.string().nullable(),
      jobs: z.number(),
    }),
  ),
});

const n = (v: number) => v.toLocaleString("fr-FR").replace(/\s/g, " ");
const when = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Abidjan",
  });
const PAYMENT_STATUS: Record<string, { label: string; tone: string }> = {
  paid: { label: "Payé", tone: "text-mint-600" },
  pending: { label: "En attente", tone: "text-muted" },
  failed: { label: "Refusé", tone: "text-danger" },
};
const SOURCE_NAMES: Record<string, string> = {
  manual: "Ajoutées par l’équipe",
  user_shared: "Partagées par les utilisateurs",
  recruiter: "Publiées par les recruteurs",
};

/** M10 · The dashboard: a chosen period against the one before, then what to handle. */
export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string; du?: string; au?: string }>;
}) {
  const s = await requireStaff("dashboard");
  const period = resolvePeriod(await searchParams);
  const [{ data: raw }, { data: ranged }] = await Promise.all([
    s.db.rpc("admin_overview"),
    s.db.rpc("admin_dashboard", { p_from: period.from, p_to: period.to }),
  ]);
  const o = overviewSchema.safeParse(raw);
  const d = dashboardSchema.safeParse(ranged);
  const sum = (key: "signups" | "applications" | "jobs" | "revenue") =>
    d.success ? d.data.series.reduce((t, row) => t + (row[key] ?? 0), 0) : 0;
  const series = (key: "signups" | "applications" | "jobs" | "revenue") =>
    d.success
      ? d.data.series.map((row) => ({ day: row.day, value: row[key] ?? 0 }))
      : [];
  const money = d.success && d.data.previous.revenue !== null;

  return (
    <>
      <div>
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Tableau de bord
        </h1>
        <p className="text-sm text-muted">
          {ROLE_LABELS[s.role]} · {ROLE_HINTS[s.role]}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <nav aria-label="Période" className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <Link
              key={p.key}
              href={`/admin?periode=${p.key}`}
              aria-current={period.key === p.key ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold ${
                period.key === p.key
                  ? "border-mint bg-mint"
                  : "border-line text-muted"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <form className="flex flex-wrap items-end gap-2" action="/admin">
          <input type="hidden" name="periode" value="perso" />
          {(
            [
              ["du", "Du", period.from],
              ["au", "Au", period.to],
            ] as const
          ).map(([name, label, value]) => (
            <label key={name} className="flex flex-col text-sm text-muted">
              {label}
              <input
                type="date"
                name={name}
                defaultValue={value}
                required
                className="min-h-11 rounded-field border border-line bg-white px-3 text-base text-navy"
              />
            </label>
          ))}
          <button
            type="submit"
            className="min-h-11 rounded-full border border-line px-4 text-sm font-bold text-navy"
          >
            Afficher
          </button>
        </form>
      </div>

      {!d.success ? (
        <p role="alert" className="text-danger">
          Les chiffres de la période n’ont pas pu être chargés.
        </p>
      ) : (
        <>
          <section
            aria-label="Chiffres de la période"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {money ? (
              <Figure
                label="Encaissé"
                value={sum("revenue")}
                unit=" FCFA"
                change={trend(sum("revenue"), d.data.previous.revenue ?? 0)}
              />
            ) : null}
            <Figure
              label="Nouveaux clients"
              value={sum("signups")}
              change={trend(sum("signups"), d.data.previous.signups)}
            />
            <Figure
              label="Candidatures"
              value={sum("applications")}
              change={trend(sum("applications"), d.data.previous.applications)}
            />
            <Figure
              label="Offres reçues"
              value={sum("jobs")}
              change={trend(sum("jobs"), d.data.previous.jobs)}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            {money ? (
              <DayChart
                title="Revenus"
                unit=" FCFA"
                kind="area"
                data={series("revenue")}
              />
            ) : null}
            <DayChart
              title="Inscriptions"
              unit=""
              kind="area"
              data={series("signups")}
            />
            <DayChart
              title="Candidatures"
              unit=""
              kind="bars"
              data={series("applications")}
            />
            <DayChart
              title="Offres reçues"
              unit=""
              kind="bars"
              data={series("jobs")}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {d.data.payments ? (
              <Panel title="Paiements récents" empty="Aucun paiement.">
                {d.data.payments.map((p) => (
                  <Row
                    key={p.created_at}
                    title={p.full_name ?? "Sans nom"}
                    detail={`${when(p.created_at)}${p.operator ? ` · ${p.operator}` : ""}`}
                    value={`${n(p.amount_fcfa)} FCFA`}
                    note={PAYMENT_STATUS[p.status]?.label ?? p.status}
                    tone={PAYMENT_STATUS[p.status]?.tone}
                  />
                ))}
              </Panel>
            ) : null}
            {d.data.clients ? (
              <Panel title="Derniers inscrits" empty="Aucune inscription.">
                {d.data.clients.map((c) => (
                  <Row
                    key={c.created_at}
                    title={c.full_name ?? "Sans nom"}
                    detail={`${when(c.created_at)}${c.city ? ` · ${c.city}` : ""}`}
                    value={c.role === "recruiter" ? "Recruteur" : ""}
                  />
                ))}
              </Panel>
            ) : null}
            <Panel title="Flux d’offres" empty="Aucune source.">
              {d.data.sources.map((src) => (
                <Row
                  key={src.name}
                  title={SOURCE_NAMES[src.name] ?? src.name}
                  detail={
                    src.last_error ??
                    (src.last_run_at
                      ? `Dernière collecte : ${when(src.last_run_at)}`
                      : "Pas de collecte automatique")
                  }
                  value={n(src.jobs)}
                  note={src.status === "active" ? "active" : "en pause"}
                />
              ))}
              <li className="pt-3 text-sm text-muted">
                Aucune API d’offres n’est encore branchée.
              </li>
            </Panel>
          </div>
        </>
      )}

      {o.success ? (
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
            aria-label="Depuis le début"
            className="grid grid-cols-2 gap-3 md:grid-cols-4"
          >
            <Stat label="Utilisateurs" value={n(o.data.users)} />
            <Stat label="CV déposés" value={n(o.data.cvs)} />
            <Stat label="Pass actifs" value={n(o.data.active_passes)} />
            <Stat label="Offres en ligne" value={n(o.data.jobs_active)} />
          </section>

          {o.data.ai_usage_30d ? (
            <div className="admin-card p-4">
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
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}

function Figure({
  label,
  value,
  unit = "",
  change,
}: {
  label: string;
  value: number;
  unit?: string;
  change: number | null;
}) {
  return (
    <div className="admin-card animate-rise p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        <CountUp value={value} />
        {unit ? <span className="text-sm font-bold">{unit}</span> : null}
      </p>
      <p
        className={`text-sm ${change === null ? "text-muted" : change < 0 ? "text-danger" : "text-mint-600"}`}
      >
        {change === null
          ? "rien à comparer"
          : `${change > 0 ? "▲ +" : change < 0 ? "▼ " : ""}${change} % sur la période d’avant`}
      </p>
    </div>
  );
}

function Panel({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode[] | React.ReactNode;
}) {
  const none =
    Array.isArray(children) && children.flat().filter(Boolean).length === 0;
  return (
    <section className="admin-card p-4">
      <h2 className="mb-2 font-bold text-navy">{title}</h2>
      {none ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul>{children}</ul>
      )}
    </section>
  );
}

function Row({
  title,
  detail,
  value,
  note,
  tone = "text-muted",
}: {
  title: string;
  detail: string;
  value: string;
  note?: string;
  tone?: string;
}) {
  return (
    <li className="flex items-center justify-between gap-3 border-t border-line py-2 first:border-t-0">
      <span className="min-w-0">
        <span className="block truncate font-semibold text-navy">{title}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-bold text-navy tabular-nums">{value}</span>
        {note ? <span className={`text-sm ${tone}`}>{note}</span> : null}
      </span>
    </li>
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
  const cls = `admin-card flex min-h-20 flex-col justify-center p-4 ${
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
    <div className="admin-card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
