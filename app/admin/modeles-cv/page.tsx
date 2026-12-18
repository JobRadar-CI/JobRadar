import type { Metadata } from "next";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import { updateTemplateAction } from "@/lib/admin/catalog-actions";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Modèles de CV" };

const n = (v: number) => v.toLocaleString("fr-FR").replace(/\s/g, " ");

/** M10 · CV templates: on/off, free or pass-only, order, how often each is used. */
export default async function AdminTemplates({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("templates");
  const { ok, code } = await searchParams;
  const { data: rows } = await s.db
    .from("cv_templates")
    .select(
      "id, slug, name, layout, ats_level, has_photo, tier, active, sort, usage_count",
    )
    .order("sort");
  const total = (rows ?? []).reduce((t, r) => t + r.usage_count, 0);

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Modèles de CV
      </h1>
      <ActionResult ok={ok} code={code} />
      <p className="text-navy">
        {rows?.filter((r) => r.active).length ?? 0} modèles proposés sur{" "}
        {rows?.length ?? 0}. Un modèle masqué reste lisible pour les CV déjà
        créés.
      </p>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <caption className="sr-only">Modèles de CV</caption>
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-semibold">Modèle</th>
              <th className="py-2 font-semibold">Lecture ATS</th>
              <th className="py-2 text-right font-semibold">Utilisations</th>
              <th className="py-2 font-semibold">Réglages</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((t) => (
              <tr
                key={t.id}
                className="border-t border-line align-middle text-navy"
              >
                <td className="py-2">
                  <strong>{t.name}</strong>
                  <span className="block text-xs text-muted">
                    {t.layout}
                    {t.has_photo ? " · photo" : ""}
                  </span>
                </td>
                <td className="py-2">
                  {t.ats_level === "++" ? "Excellente" : "Bonne"}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {n(t.usage_count)}
                  {total ? (
                    <span className="block text-xs text-muted">
                      {Math.round((t.usage_count / total) * 100)} %
                    </span>
                  ) : null}
                </td>
                <td className="py-2">
                  <form
                    action={updateTemplateAction}
                    className="flex flex-wrap items-center gap-3"
                  >
                    <input type="hidden" name="id" value={t.id} />
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        name="active"
                        defaultChecked={t.active}
                        className="size-5"
                      />
                      Proposé
                    </label>
                    <label className="sr-only" htmlFor={`tier-${t.id}`}>
                      Accès au modèle {t.name}
                    </label>
                    <select
                      id={`tier-${t.id}`}
                      name="tier"
                      defaultValue={t.tier}
                      className="min-h-11 rounded-field border border-line bg-white px-3 text-base"
                    >
                      <option value="free">Gratuit</option>
                      <option value="pass">Avec un pass</option>
                    </select>
                    <label className="flex items-center gap-2">
                      Ordre
                      <input
                        name="sort"
                        type="number"
                        min={0}
                        max={999}
                        defaultValue={t.sort}
                        className="min-h-11 w-20 rounded-field border border-line bg-white px-3 text-base"
                      />
                    </label>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-full border border-line px-4 font-semibold hover:bg-bg"
                    >
                      Enregistrer
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
