import { requireStaff } from "@/lib/admin/guard";
import { csvResponse, toCsv } from "@/lib/admin/csv";

/** M10 · Payments export (admins only), journalised. No phone, e-mail or raw data. */
export async function GET(request: Request) {
  const s = await requireStaff("payments");
  const statut = new URL(request.url).searchParams.get("statut");
  const filter =
    statut && ["pending", "paid", "failed"].includes(statut)
      ? statut
      : undefined;
  const { data, error } = await s.db.rpc("admin_payments", {
    p_status: filter,
    p_limit: 1000,
  });
  if (error) return new Response("Export impossible.", { status: 500 });
  await s.db.rpc("log_admin_action", {
    p_action: "payments.exported",
    p_target: filter ?? "all",
    p_meta: { rows: data.length },
  });
  const csv = toCsv(
    [
      "Date",
      "Payé le",
      "Nom",
      "Formule",
      "Montant (FCFA)",
      "Moyen",
      "Opérateur",
      "Statut",
      "Référence",
      "Reçu",
    ],
    data.map((r) => [
      r.created_at,
      r.paid_at,
      r.full_name,
      r.plan,
      r.amount_fcfa,
      r.provider,
      r.operator,
      r.status,
      r.provider_ref,
      r.receipt_number,
    ]),
  );
  return csvResponse(
    `jobradar-paiements-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
  );
}
