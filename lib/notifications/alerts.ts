import type { SupabaseClient } from "@supabase/supabase-js";
import { applyOfferFilters } from "@/lib/matching/offer-filters";
import { filtersHref, pickFilters } from "@/lib/matching/saved-filters";
import type { Database } from "@/lib/supabase/database.types";
import { alertMessage, isAlertDue } from "./plan";
import type { PushMessage } from "./push";

type Db = SupabaseClient<Database>;

/** Saved searches looked at per run, oldest checked first (the rest wait an hour). */
const ALERTS_PER_RUN = 200;

export type AlertHit = {
  filterId: string;
  userId: string;
  message: PushMessage;
  push: boolean;
  email: boolean;
};

/**
 * M6 · Saved-search alerts, for the hourly cron (service role). For each due alert,
 * counts the offers that arrived in the catalogue since its last check (never the
 * suspicious ones). Returns what to announce and every alert that was checked.
 */
export async function collectAlerts(
  db: Db,
  now: Date,
): Promise<{ hits: AlertHit[]; checked: string[] }> {
  const { data: rows, error } = await db
    .from("saved_filters")
    .select(
      "id, user_id, name, filters, alert_frequency, alert_push, alert_email, alert_checked_at, created_at",
    )
    .neq("alert_frequency", "off")
    .order("alert_checked_at", { ascending: true, nullsFirst: true })
    .limit(ALERTS_PER_RUN * 3);
  if (error || !rows) return { hits: [], checked: [] };
  const due = rows
    .filter((r) => isAlertDue(r.alert_frequency, r.alert_checked_at, now))
    .slice(0, ALERTS_PER_RUN);

  const hits: AlertHit[] = [];
  const checked: string[] = [];
  const stamp = now.toISOString();
  for (const alert of due) {
    const filters = pickFilters(
      (alert.filters ?? {}) as Record<string, unknown>,
    );
    const since = alert.alert_checked_at ?? alert.created_at;
    const {
      data: jobs,
      count,
      error: jobsError,
    } = await applyOfferFilters(
      db
        .from("jobs")
        .select("id, title", { count: "exact" })
        .is("owner_id", null)
        .eq("status", "published")
        .eq("is_suspicious", false)
        .gt("expires_at", stamp)
        .gt("created_at", since)
        .lte("created_at", stamp),
      filters,
      now,
    )
      .order("created_at", { ascending: false })
      .limit(3);
    if (jobsError) continue;
    checked.push(alert.id);
    if (!count) continue;
    hits.push({
      filterId: alert.id,
      userId: alert.user_id,
      message: alertMessage(
        alert.name,
        count,
        (jobs ?? []).map((j) => j.title),
        filtersHref(filters),
      ),
      push: alert.alert_push,
      email: alert.alert_email,
    });
  }
  return { hits, checked };
}
