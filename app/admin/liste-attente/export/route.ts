import { requireStaff } from "@/lib/admin/guard";
import { csvResponse, toCsv } from "@/lib/admin/csv";

/** M10 · Waiting list export (admins only), journalised. Name and city only. */
export async function GET() {
  const s = await requireStaff("waitlist");
  const { data, error } = await s.db.rpc("admin_waitlist");
  if (error) return new Response("Export impossible.", { status: 500 });
  await s.db.rpc("log_admin_action", {
    p_action: "waitlist.exported",
    p_target: "all",
    p_meta: { rows: data.length },
  });
  const csv = toCsv(
    ["Date", "Nom", "Ville", "Formule", "Moyen souhaité"],
    data.map((r) => [r.created_at, r.full_name, r.city, r.plan, r.operator]),
  );
  return csvResponse(
    `jobradar-liste-attente-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
  );
}
