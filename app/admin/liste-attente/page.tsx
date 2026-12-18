import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Liste d’attente" };

const OPERATORS: Record<string, string> = {
  wave: "Wave",
  orange: "Orange Money",
  mtn: "MTN MoMo",
  moov: "Moov Money",
};
const PLANS: Record<string, string> = {
  week: "Pass 7 jours",
  month: "Pass Mensuel",
};

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    dateStyle: "short",
    timeZone: "Africa/Abidjan",
  });

/** M10 · People waiting for Mobile Money payments to open (admins only). */
export default async function AdminWaitlist() {
  const s = await requireStaff("waitlist");
  const { data: rows, error } = await s.db.rpc("admin_waitlist");
  const list = rows ?? [];
  const count = (key: "plan" | "operator", value: string) =>
    list.filter((r) => r[key] === value).length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Liste d’attente des paiements
        </h1>
        <a
          href="/admin/liste-attente/export"
          className="inline-flex min-h-11 items-center rounded-full border border-navy px-5 font-semibold text-navy hover:bg-white"
        >
          Exporter (CSV)
        </a>
      </div>
      <p className="text-navy">
        Les personnes qui ont demandé à être prévenues à l’ouverture du paiement
        Mobile Money. Comptes de test exclus.
      </p>
      {error ? (
        <p role="alert" className="text-danger">
          La liste n’a pas pu être chargée.
        </p>
      ) : (
        <>
          <section
            aria-label="Répartition"
            className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7"
          >
            <Stat label="Demandes" value={list.length} />
            {Object.entries(PLANS).map(([code, label]) => (
              <Stat key={code} label={label} value={count("plan", code)} />
            ))}
            {Object.entries(OPERATORS).map(([code, label]) => (
              <Stat key={code} label={label} value={count("operator", code)} />
            ))}
          </section>
          <Card className="overflow-x-auto">
            {!list.length ? (
              <p className="text-muted">Personne pour le moment.</p>
            ) : (
              <table className="w-full min-w-[560px] text-left text-sm">
                <caption className="sr-only">Demandes</caption>
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 font-semibold">Date</th>
                    <th className="py-2 font-semibold">Nom</th>
                    <th className="py-2 font-semibold">Ville</th>
                    <th className="py-2 font-semibold">Formule</th>
                    <th className="py-2 font-semibold">Moyen souhaité</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r, i) => (
                    <tr key={i} className="border-t border-line text-navy">
                      <td className="py-2">{date(r.created_at)}</td>
                      <td className="py-2">{r.full_name ?? "—"}</td>
                      <td className="py-2">{r.city ?? "—"}</td>
                      <td className="py-2">{PLANS[r.plan] ?? r.plan}</td>
                      <td className="py-2">
                        {r.operator
                          ? (OPERATORS[r.operator] ?? r.operator)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card border border-line bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-display text-2xl font-extrabold text-navy tabular-nums">
        {value}
      </p>
    </div>
  );
}
