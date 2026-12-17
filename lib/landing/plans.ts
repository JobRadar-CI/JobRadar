import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

export type PublicPlan = {
  code: string;
  name: string;
  amountFcfa: number;
  durationDays: number | null;
  tagline: string | null;
  features: { label: string; value: string }[];
  highlight: boolean;
};

/**
 * Active plans for the public home page, read without cookies so the page stays static
 * (revalidated every hour). Empty when the database is not configured or unreachable:
 * the pricing section then says the offers are coming, it never invents a price.
 */
export async function getPublicPlans(): Promise<PublicPlan[]> {
  const env = getSupabaseEnv();
  if (!env) return [];
  try {
    const db = createClient<Database>(env.url, env.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db
      .from("plans")
      .select(
        "code, name, amount_fcfa, duration_days, tagline, features, highlight",
      )
      .eq("active", true)
      .order("position");
    if (error || !data) return [];
    return data.map((p) => ({
      code: p.code,
      name: p.name,
      amountFcfa: p.amount_fcfa,
      durationDays: p.duration_days,
      tagline: p.tagline,
      features: Array.isArray(p.features)
        ? (p.features as unknown[]).flatMap((f) =>
            f &&
            typeof f === "object" &&
            typeof (f as { label?: unknown }).label === "string" &&
            typeof (f as { value?: unknown }).value === "string"
              ? [f as { label: string; value: string }]
              : [],
          )
        : [],
      highlight: p.highlight,
    }));
  } catch {
    return [];
  }
}

export function formatFcfa(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/ | /g, " ")} FCFA`;
}
