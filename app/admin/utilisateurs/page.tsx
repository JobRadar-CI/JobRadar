import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";
import { setSuspendedAction } from "@/lib/admin/team-actions";

export const metadata: Metadata = { title: "Utilisateurs" };

const PLAN: Record<string, string> = {
  free: "Gratuit",
  week: "Pass 7 jours",
  month: "Pass Mensuel",
};

/** Support view: no e-mail, phone or CV content (data minimisation, CLAUDE.md §15). */
export default async function AdminUsers({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const s = await requireStaff("users");
  const isAdmin = s.role === "admin";
  const { q } = await searchParams;
  const search =
    typeof q === "string" && q.trim() ? q.trim().slice(0, 60) : null;
  const { data: users, error } = await s.db.rpc("admin_users", {
    p_search: search ?? undefined,
    p_limit: 100,
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Utilisateurs
        </h1>
        {isAdmin ? (
          <a
            href="/admin/utilisateurs/export"
            className="inline-flex min-h-11 items-center rounded-full border border-navy px-5 font-semibold text-navy hover:bg-white"
          >
            Exporter (CSV)
          </a>
        ) : null}
      </div>
      <form role="search" className="flex flex-wrap gap-2">
        <label htmlFor="admin-q" className="sr-only">
          Chercher par nom
        </label>
        <input
          id="admin-q"
          name="q"
          defaultValue={search ?? ""}
          placeholder="Chercher par nom"
          className="min-h-12 flex-1 rounded-[14px] border border-line bg-white px-4 text-base text-navy"
        />
        <button
          type="submit"
          className="min-h-12 rounded-full bg-navy px-6 font-bold text-white"
        >
          Chercher
        </button>
      </form>
      <Card className="overflow-x-auto">
        {error ? (
          <p role="alert" className="text-danger">
            La liste n’a pas pu être chargée.
          </p>
        ) : !users?.length ? (
          <p className="text-muted">Personne ne correspond.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">100 derniers inscrits</caption>
            <thead className="text-muted">
              <tr>
                <th className="py-2 font-semibold">Nom</th>
                <th className="py-2 font-semibold">Ville</th>
                <th className="py-2 font-semibold">Formule</th>
                <th className="py-2 font-semibold">CV</th>
                <th className="py-2 text-right font-semibold">Candidatures</th>
                <th className="py-2 text-right font-semibold">Inscription</th>
                {isAdmin ? (
                  <th className="py-2 text-right font-semibold">Compte</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id} className="border-t border-line text-navy">
                  <td className="py-2">
                    {u.full_name ?? "—"}
                    {u.suspended_at ? (
                      <span className="ml-2 rounded-full bg-danger-50 px-2 py-0.5 text-xs font-semibold text-danger">
                        Suspendu
                      </span>
                    ) : null}
                    {u.role !== "candidate" ? (
                      <span className="ml-2 rounded-full bg-navy px-2 py-0.5 text-xs text-white">
                        {u.role}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2">{u.city ?? "—"}</td>
                  <td className="py-2">{PLAN[u.plan] ?? u.plan}</td>
                  <td className="py-2">{u.has_cv ? "Oui" : "Non"}</td>
                  <td className="py-2 text-right tabular-nums">
                    {u.applications}
                  </td>
                  <td className="py-2 text-right">
                    {new Date(u.created_at).toLocaleDateString("fr-FR", {
                      timeZone: "Africa/Abidjan",
                    })}
                  </td>
                  {isAdmin ? (
                    <td className="py-2 text-right">
                      {u.role === "admin" ? (
                        "—"
                      ) : (
                        <form action={setSuspendedAction}>
                          <input
                            type="hidden"
                            name="userId"
                            value={u.user_id}
                          />
                          <input
                            type="hidden"
                            name="suspend"
                            value={u.suspended_at ? "0" : "1"}
                          />
                          <button
                            type="submit"
                            className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-navy hover:bg-bg"
                          >
                            {u.suspended_at ? "Réactiver" : "Suspendre"}
                          </button>
                        </form>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
