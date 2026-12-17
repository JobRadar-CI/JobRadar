import { publicDb } from "@/lib/public-db";

export type FlagKey = "signups_open" | "recruiters_open";

/**
 * A feature flag switched in the back-office (M10 › Paramètres). Fails open: when the
 * database cannot be read, the site keeps working as if the flag were on.
 */
export async function isFlagOn(key: FlagKey): Promise<boolean> {
  const db = publicDb();
  if (!db) return true;
  try {
    const { data, error } = await db
      .from("feature_flags")
      .select("enabled")
      .eq("key", key)
      .maybeSingle();
    if (error || !data) return true;
    return data.enabled;
  } catch {
    return true;
  }
}

export const SIGNUPS_CLOSED =
  "Les inscriptions sont fermées pour le moment. Reviens très bientôt !";
