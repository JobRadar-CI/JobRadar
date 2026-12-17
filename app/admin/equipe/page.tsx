import type { Metadata } from "next";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";
import {
  ROLE_HINTS,
  ROLE_LABELS,
  STAFF_ROLES,
  isStaffRole,
} from "@/lib/admin/roles";
import { addMemberAction, setRoleAction } from "@/lib/admin/team-actions";

export const metadata: Metadata = { title: "Équipe" };

const selectClass =
  "min-h-11 rounded-field border border-line bg-white px-3 text-base text-navy";

/** M10 · Back-office team: roles, two-step status, add or remove a member. */
export default async function AdminTeam({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("team");
  const { ok, code } = await searchParams;
  const { data: team, error } = await s.db.rpc("admin_team");

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">Équipe</h1>
      <ActionResult ok={ok} code={code} />
      <Card className="overflow-x-auto">
        {error ? (
          <p role="alert" className="text-danger">
            La liste n’a pas pu être chargée.
          </p>
        ) : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">Membres du back-office</caption>
            <thead className="text-muted">
              <tr>
                <th className="py-2 font-semibold">Nom</th>
                <th className="py-2 font-semibold">E-mail</th>
                <th className="py-2 font-semibold">Double vérification</th>
                <th className="py-2 font-semibold">Rôle</th>
              </tr>
            </thead>
            <tbody>
              {(team ?? []).map((m) => (
                <tr
                  key={m.user_id}
                  className="border-t border-line align-middle text-navy"
                >
                  <td className="py-2">{m.full_name ?? "—"}</td>
                  <td className="py-2">{m.email}</td>
                  <td className="py-2">
                    {m.has_mfa ? (
                      <span className="rounded-full bg-mint-100 px-2 py-0.5 text-xs font-semibold text-mint-700">
                        Activée
                      </span>
                    ) : (
                      <span className="rounded-full bg-warn-50 px-2 py-0.5 text-xs font-semibold text-navy">
                        À activer
                      </span>
                    )}
                  </td>
                  <td className="py-2">
                    {m.user_id === s.userId ? (
                      <span>
                        {isStaffRole(m.role) ? ROLE_LABELS[m.role] : m.role}{" "}
                        (toi)
                      </span>
                    ) : (
                      <form
                        action={setRoleAction}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input type="hidden" name="userId" value={m.user_id} />
                        <label
                          className="sr-only"
                          htmlFor={`role-${m.user_id}`}
                        >
                          Rôle de {m.full_name ?? m.email}
                        </label>
                        <select
                          id={`role-${m.user_id}`}
                          name="role"
                          defaultValue={m.role}
                          className={selectClass}
                        >
                          {STAFF_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                          <option value="candidate">Retirer de l’équipe</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold hover:bg-bg"
                        >
                          Changer
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold text-navy">
          Ajouter un membre
        </h2>
        <p className="text-sm text-muted">
          La personne doit déjà avoir un compte JobRadar. À sa prochaine
          connexion, elle activera la double vérification.
        </p>
        <form
          action={addMemberAction}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="member-email"
              className="text-sm font-semibold text-navy"
            >
              E-mail
            </label>
            <input
              id="member-email"
              name="email"
              type="email"
              required
              className="min-h-11 w-72 rounded-field border border-line bg-white px-3 text-base text-navy"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="member-role"
              className="text-sm font-semibold text-navy"
            >
              Rôle
            </label>
            <select
              id="member-role"
              name="role"
              defaultValue="viewer"
              className={selectClass}
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full bg-navy px-6 font-bold text-white"
          >
            Ajouter
          </button>
        </form>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {STAFF_ROLES.map((r) => (
            <div key={r}>
              <dt className="font-semibold text-navy">{ROLE_LABELS[r]}</dt>
              <dd className="text-muted">{ROLE_HINTS[r]}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
