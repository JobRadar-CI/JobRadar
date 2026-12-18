import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Journal" };

const LABELS: Record<string, string> = {
  "job.marked_safe": "Offre marquée sûre",
  "job.hidden": "Offre retirée",
  "job.created_manual": "Offre publiée à la main",
  "source.active": "Source relancée",
  "source.paused": "Source mise en pause",
  "payment.paid": "Pass payé",
  "account.deleted": "Compte supprimé",
  "contact.read": "Message lu",
  "contact.closed": "Message traité",
  "contact.new": "Message rouvert",
  "user.suspended": "Compte suspendu",
  "user.reactivated": "Compte réactivé",
  "team.role_changed": "Rôle changé",
  "team.admin_created": "Admin désigné (script)",
  "flag.changed": "Paramètre changé",
  "testimonial.created": "Témoignage ajouté",
  "testimonial.published": "Témoignage publié",
  "testimonial.unpublished": "Témoignage retiré",
  "testimonial.deleted": "Témoignage supprimé",
  "plan.updated": "Formule modifiée",
  "template.updated": "Modèle de CV modifié",
  "payments.exported": "Paiements exportés",
  "users.exported": "Utilisateurs exportés",
  "waitlist.exported": "Liste d’attente exportée",
  "announcement.created": "Annonce publiée",
  "announcement.ended": "Annonce arrêtée",
  "account.exported": "Données téléchargées (anonyme)",
  "company.verified": "Entreprise vérifiée",
  "company.rejected": "Entreprise refusée",
  "job.published": "Offre publiée",
  "job.rejected": "Offre refusée",
};

/** Audit log (CLAUDE.md §17): admin actions, payments and account deletions. */
export default async function AdminJournal() {
  const s = await requireStaff("journal");
  const { data: rows } = await s.db
    .from("audit_log")
    .select("id, action, target, meta, actor_id, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Journal
      </h1>
      <Card className="overflow-x-auto">
        {!rows?.length ? (
          <p className="text-muted">Le journal est vide.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">100 dernières actions</caption>
            <thead className="text-muted">
              <tr>
                <th className="py-2 font-semibold">Date</th>
                <th className="py-2 font-semibold">Action</th>
                <th className="py-2 font-semibold">Cible</th>
                <th className="py-2 font-semibold">Détails</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-line align-top text-navy"
                >
                  <td className="py-2 whitespace-nowrap">
                    {new Date(r.created_at).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                      timeZone: "Africa/Abidjan",
                    })}
                  </td>
                  <td className="py-2">{LABELS[r.action] ?? r.action}</td>
                  <td className="py-2 font-mono text-xs">
                    {r.target ? r.target.slice(0, 8) : "—"}
                  </td>
                  <td className="py-2 font-mono text-xs">
                    {r.meta && Object.keys(r.meta).length
                      ? JSON.stringify(r.meta)
                      : "—"}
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
