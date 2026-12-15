import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

/**
 * Abuse limits per user and action (CLAUDE.md §15), on top of the plan quotas.
 * Generous for normal use, they only stop scripts and runaway loops.
 */
export const RATE_LIMITS = {
  agent: { max: 12, windowSeconds: 60 },
  cv_upload: { max: 10, windowSeconds: 3600 },
  application_prepare: { max: 30, windowSeconds: 3600 },
  application_jobradar: { max: 20, windowSeconds: 3600 },
  recruiter_message: { max: 60, windowSeconds: 3600 },
  push_test: { max: 5, windowSeconds: 3600 },
  offline_snapshot: { max: 60, windowSeconds: 3600 },
  data_export: { max: 5, windowSeconds: 3600 },
  external_offer: { max: 20, windowSeconds: 3600 },
  interview_feedback: { max: 20, windowSeconds: 3600 },
  company_invite: { max: 20, windowSeconds: 3600 },
  recruiter_job: { max: 60, windowSeconds: 3600 },
} as const;
export type RateLimitedAction = keyof typeof RATE_LIMITS;

/**
 * True when the action may go ahead. If the check cannot run, the action is allowed:
 * a database hiccup must not lock users out (logged without personal data).
 */
export async function withinRateLimit(
  db: Db,
  action: RateLimitedAction,
): Promise<boolean> {
  const { max, windowSeconds } = RATE_LIMITS[action];
  const { data, error } = await db.rpc("hit_rate_limit", {
    p_action: action,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.warn(
      `[rate-limit] check failed action=${action} code=${error.code ?? "unknown"}`,
    );
    return true;
  }
  return data !== false;
}

export const RATE_LIMIT_MESSAGE =
  "Doucement 🙂 Trop de demandes d’un coup. Réessaie dans quelques minutes.";
