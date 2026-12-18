import { requireAdmin } from "@/lib/admin/guard";
import { csvResponse, toCsv } from "@/lib/admin/csv";

/**
 * M10 · Users export (admins only), journalised. No sensitive data: no e-mail, phone
 * or CV content, the same columns as the list.
 */
export async function GET() {
  const s = await requireAdmin();
  const { data, error } = await s.db.rpc("admin_users", { p_limit: 200 });
  if (error) return new Response("Export impossible.", { status: 500 });
  await s.db.rpc("log_admin_action", {
    p_action: "users.exported",
    p_target: "all",
    p_meta: { rows: data.length },
  });
  const csv = toCsv(
    [
      "Nom",
      "Ville",
      "Rôle",
      "Formule",
      "CV déposé",
      "Candidatures",
      "Inscription",
      "Suspendu le",
    ],
    data.map((u) => [
      u.full_name,
      u.city,
      u.role,
      u.plan,
      u.has_cv ? "oui" : "non",
      u.applications,
      u.created_at,
      u.suspended_at,
    ]),
  );
  return csvResponse(
    `jobradar-utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
  );
}
