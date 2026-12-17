import type { Metadata } from "next";
import { ActionResult } from "@/components/features/admin/ActionResult";
import { Card } from "@/components/ui/Card";
import { requireStaff } from "@/lib/admin/guard";
import { setFlagAction } from "@/lib/admin/team-actions";

export const metadata: Metadata = { title: "Paramètres" };

/** M10 · Feature flags. Each change is journalised (database trigger). */
export default async function AdminSettings({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; code?: string }>;
}) {
  const s = await requireStaff("settings");
  const { ok, code } = await searchParams;
  const { data: flags } = await s.db
    .from("feature_flags")
    .select("key, label, description, enabled, updated_at")
    .order("key");

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold text-navy">
        Paramètres
      </h1>
      <ActionResult ok={ok} code={code} />
      <ul className="flex flex-col gap-3">
        {(flags ?? []).map((f) => (
          <li key={f.key}>
            <Card className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-navy">{f.label}</p>
                {f.description ? (
                  <p className="text-sm text-muted">{f.description}</p>
                ) : null}
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  f.enabled
                    ? "bg-mint-100 text-mint-700"
                    : "bg-danger-50 text-danger"
                }`}
              >
                {f.enabled ? "Ouvert" : "Fermé"}
              </span>
              <form action={setFlagAction}>
                <input type="hidden" name="key" value={f.key} />
                <input
                  type="hidden"
                  name="enabled"
                  value={f.enabled ? "0" : "1"}
                />
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center rounded-full border border-navy px-5 font-semibold text-navy hover:bg-bg"
                >
                  {f.enabled ? "Fermer" : "Ouvrir"}
                </button>
              </form>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
