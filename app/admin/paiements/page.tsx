import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Paiements" };

const STATUS: Record<string, string> = {
  pending: "En attente",
  paid: "Payé",
  failed: "Refusé",
};

const PLAN: Record<string, string> = {
  week: "Pass 7 jours",
  month: "Pass Mensuel",
};

const n = (v: number) => v.toLocaleString("fr-FR").replace(/\s/g, " ");
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Africa/Abidjan",
      })
    : "—";

/** M10 · Payments (admins only): list, filter, export. Never the payer's phone. */
export default async function AdminPayments({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string }>;
}) {
  const s = await requireStaff("payments");
  const { statut } = await searchParams;
  const filter = statut && statut in STATUS ? statut : undefined;
  const { data: rows, error } = await s.db.rpc("admin_payments", {
    p_status: filter,
    p_limit: 200,
  });
  const paid = (rows ?? []).filter((r) => r.status === "paid");
  const total = paid.reduce((t, r) => t + r.amount_fcfa, 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Paiements
        </h1>
        <a
          href={`/admin/paiements/export${filter ? `?statut=${filter}` : ""}`}
          className="inline-flex min-h-11 items-center rounded-full border border-navy px-5 font-semibold text-navy hover:bg-white"
        >
          Exporter (CSV)
        </a>
      </div>
      <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
        {[["", "Tous"], ...Object.entries(STATUS)].map(([value, label]) => (
          <a
            key={value}
            href={
              value ? `/admin/paiements?statut=${value}` : "/admin/paiements"
            }
            aria-current={(filter ?? "") === value ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy aria-[current=page]:bg-navy aria-[current=page]:text-white"
          >
            {label}
          </a>
        ))}
      </nav>
      <p className="text-navy">
        {n(paid.length)} paiement(s) réussi(s) dans cette liste, pour{" "}
        <strong>{n(total)} FCFA</strong>.
      </p>
      <Card className="overflow-x-auto">
        {error ? (
          <p role="alert" className="text-danger">
            La liste n’a pas pu être chargée.
          </p>
        ) : !rows?.length ? (
          <p className="text-muted">Aucun paiement.</p>
        ) : (
          <table className="w-full min-w-[860px] text-left text-sm">
            <caption className="sr-only">200 derniers paiements</caption>
            <thead className="text-muted">
              <tr>
                <th className="py-2 font-semibold">Date</th>
                <th className="py-2 font-semibold">Nom</th>
                <th className="py-2 font-semibold">Formule</th>
                <th className="py-2 text-right font-semibold">Montant</th>
                <th className="py-2 font-semibold">Moyen</th>
                <th className="py-2 font-semibold">Statut</th>
                <th className="py-2 font-semibold">Référence</th>
                <th className="py-2 font-semibold">Reçu</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line text-navy">
                  <td className="py-2 whitespace-nowrap">
                    {when(r.paid_at ?? r.created_at)}
                  </td>
                  <td className="py-2">{r.full_name ?? "—"}</td>
                  <td className="py-2">{PLAN[r.plan] ?? r.plan}</td>
                  <td className="py-2 text-right tabular-nums">
                    {n(r.amount_fcfa)} FCFA
                  </td>
                  <td className="py-2">
                    {[r.provider, r.operator].filter(Boolean).join(" · ")}
                  </td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        r.status === "paid"
                          ? "bg-mint-100 text-mint-700"
                          : r.status === "failed"
                            ? "bg-danger-50 text-danger"
                            : "bg-warn-50 text-navy"
                      }`}
                    >
                      {STATUS[r.status] ?? r.status}
                    </span>
                  </td>
                  <td className="py-2 font-mono text-xs">{r.provider_ref}</td>
                  <td className="py-2 tabular-nums">
                    {r.receipt_number ? `N° ${r.receipt_number}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
