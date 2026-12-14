import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { PlanCode } from "@/lib/payments/billing";
import { TEMPLATES, type TemplateDef } from "./manifest";

type Db = SupabaseClient<Database>;

export type CatalogEntry = TemplateDef & {
  /** Name, rights and order come from the `cv_templates` table (editable by admins). */
  tier: "free" | "pass";
  sort: number;
};

/** Used only if the table cannot be read: the 6 free templates of the spec. */
const FREE_FALLBACK = new Set([
  "clair",
  "moderne",
  "abidjan",
  "ivoire",
  "compact",
  "premier-emploi",
]);

export const fallbackCatalog = (): CatalogEntry[] =>
  TEMPLATES.map((t, i) => ({
    ...t,
    tier: FREE_FALLBACK.has(t.slug) ? "free" : "pass",
    sort: i + 1,
  }));

/** Active templates, in the admin's order. Rights are read from the database. */
export async function getCatalog(db: Db | null): Promise<CatalogEntry[]> {
  if (!db) return fallbackCatalog();
  const { data, error } = await db
    .from("cv_templates")
    .select("slug, name, tier, sort")
    .order("sort");
  if (error || !data?.length) return fallbackCatalog();
  const bySlug = new Map<string, TemplateDef>(
    TEMPLATES.map((t) => [t.slug, t]),
  );
  return data.flatMap((row) => {
    const def = bySlug.get(row.slug);
    if (!def) return [];
    return [
      {
        ...def,
        name: row.name,
        tier: row.tier === "pass" ? ("pass" as const) : ("free" as const),
        sort: row.sort,
      },
    ];
  });
}

export const canUseTemplate = (
  entry: Pick<CatalogEntry, "tier">,
  plan: PlanCode,
) => entry.tier === "free" || plan !== "free";

/** The template to actually render for this plan: a locked one falls back to « Clair ». */
export function allowedTemplate(
  catalog: CatalogEntry[],
  slug: string | null | undefined,
  plan: PlanCode,
): string {
  const entry = catalog.find((t) => t.slug === slug);
  return entry && canUseTemplate(entry, plan) ? entry.slug : "clair";
}
