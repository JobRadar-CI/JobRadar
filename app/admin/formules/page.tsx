import type { Metadata } from "next";
import Link from "next/link";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import { updatePlanAction } from "@/lib/admin/catalog-actions";
import { requireStaff } from "@/lib/admin/guard";
import { LIMIT_FIELDS, featuresToText } from "@/lib/admin/plan-form";

export const metadata: Metadata = { title: "Formules" };

const field =
  "min-h-11 w-full rounded-field border border-line bg-white px-3 text-base text-navy";
const labelCls = "text-sm font-semibold text-navy";

/** M10 · Plans: price, duration, quotas and texts shown on the passes page. */
export default async function AdminPlans({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("plans");
  const { ok, code } = await searchParams;
  const { data: plans } = await s.db
    .from("plans")
    .select(
      "code, name, amount_fcfa, duration_days, tagline, limits, features, active, highlight, position",
    )
    .order("position");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-navy">
          Formules
        </h1>
        <Link
          href="/profil/abonnement"
          className="inline-flex min-h-11 items-center font-semibold text-blue underline"
        >
          Voir la page des pass
        </Link>
      </div>
      <ActionResult ok={ok} code={code} />
      <p className="text-navy">
        Chaque enregistrement est journalisé. Un quota vide veut dire « illimité
        ». La page d’accueil et la page des pass se mettent à jour dans l’heure.
      </p>
      <div className="grid gap-4 xl:grid-cols-3">
        {(plans ?? []).map((p) => {
          const limits = (p.limits ?? {}) as Record<string, number>;
          const id = (k: string) => `${p.code}-${k}`;
          return (
            <Card key={p.code}>
              <form action={updatePlanAction} className="flex flex-col gap-3">
                <input type="hidden" name="code" value={p.code} />
                <h2 className="font-display text-xl font-bold text-navy">
                  {p.name}{" "}
                  <span className="font-mono text-sm font-normal text-muted">
                    ({p.code})
                  </span>
                </h2>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id("name")} className={labelCls}>
                    Nom affiché
                  </label>
                  <input
                    id={id("name")}
                    name="name"
                    defaultValue={p.name}
                    required
                    maxLength={40}
                    className={field}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={id("amount")} className={labelCls}>
                      Prix (FCFA)
                    </label>
                    <input
                      id={id("amount")}
                      name="amountFcfa"
                      type="number"
                      min={0}
                      step={50}
                      defaultValue={p.amount_fcfa}
                      readOnly={p.code === "free"}
                      className={field}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={id("duration")} className={labelCls}>
                      Durée (jours)
                    </label>
                    <input
                      id={id("duration")}
                      name="durationDays"
                      type="number"
                      min={1}
                      max={366}
                      defaultValue={p.duration_days ?? ""}
                      readOnly={p.code === "free"}
                      className={field}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id("tagline")} className={labelCls}>
                    Accroche
                  </label>
                  <input
                    id={id("tagline")}
                    name="tagline"
                    defaultValue={p.tagline ?? ""}
                    maxLength={120}
                    className={field}
                  />
                </div>
                <fieldset className="grid grid-cols-2 gap-3">
                  <legend className={`${labelCls} mb-1.5`}>Quotas</legend>
                  {LIMIT_FIELDS.map((l) => (
                    <div key={l.key} className="flex flex-col gap-1.5">
                      <label htmlFor={id(l.key)} className="text-sm text-navy">
                        {l.label}
                      </label>
                      <input
                        id={id(l.key)}
                        name={`limit_${l.key}`}
                        type="number"
                        min={0}
                        placeholder="Illimité"
                        defaultValue={limits[l.key] ?? ""}
                        className={field}
                      />
                    </div>
                  ))}
                </fieldset>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={id("features")} className={labelCls}>
                    Avantages affichés (un par ligne, « Libellé : valeur »)
                  </label>
                  <textarea
                    id={id("features")}
                    name="features"
                    rows={6}
                    defaultValue={featuresToText(p.features)}
                    className="rounded-field border border-line bg-white px-3 py-2 text-base text-navy"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex min-h-11 items-center gap-2 text-navy">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={p.active}
                      disabled={p.code === "free"}
                      className="size-5"
                    />
                    Proposée
                  </label>
                  {p.code === "free" ? (
                    <input type="hidden" name="active" value="on" />
                  ) : null}
                  <label className="flex min-h-11 items-center gap-2 text-navy">
                    <input
                      type="checkbox"
                      name="highlight"
                      defaultChecked={p.highlight}
                      className="size-5"
                    />
                    Mise en avant
                  </label>
                  <label className="flex items-center gap-2 text-navy">
                    Ordre
                    <input
                      name="position"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={p.position}
                      className="min-h-11 w-20 rounded-field border border-line bg-white px-3 text-base"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-6 font-bold text-white"
                >
                  Enregistrer {p.name}
                </button>
              </form>
            </Card>
          );
        })}
      </div>
    </>
  );
}
