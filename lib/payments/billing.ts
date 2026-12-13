import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;
const DAY = 86_400_000;

export type PlanCode = "free" | "week" | "month";

export type PlanOffer = {
  code: PlanCode;
  name: string;
  amountFcfa: number;
  durationDays: number | null;
  limits: Record<string, number>;
};

export type QuotaKind =
  "agent_messages" | "cover_letters" | "cv_generations" | "matches_viewed";

const quotaResultSchema = z.object({
  allowed: z.boolean(),
  used: z.number(),
  limit: z.number().nullable(),
  plan: z.string(),
});
export type QuotaResult = z.infer<typeof quotaResultSchema>;

/**
 * Counts one use of a quota for the signed-in user (or only reads it with dryRun).
 * The check and the increment happen in the database, in one step (use_quota).
 * If the check cannot run, the action is allowed: a database hiccup must not lock
 * users out (the abuse risk is low and the server logs it).
 */
export async function checkQuota(
  db: Db,
  kind: QuotaKind,
  dryRun = false,
): Promise<QuotaResult> {
  const { data, error } = await db.rpc("use_quota", {
    p_kind: kind,
    p_dry_run: dryRun,
  });
  const parsed = quotaResultSchema.safeParse(data);
  if (error || !parsed.success) {
    console.warn(
      `[quota] check failed kind=${kind} code=${error?.code ?? "parse"}`,
    );
    return { allowed: true, used: 0, limit: null, plan: "free" };
  }
  return parsed.data;
}

/** End of a pass bought now: after the current pass if one is running (CLAUDE.md §12). */
export function passEnd(
  currentEnd: Date | null,
  durationDays: number,
  now = new Date(),
): Date {
  const start = currentEnd && currentEnd > now ? currentEnd : now;
  return new Date(start.getTime() + durationDays * DAY);
}

/** "25 décembre", in Abidjan time (UTC+0). */
export function dayLabel(date: Date): string {
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Abidjan",
  });
}

export type Billing = {
  plan: PlanCode;
  planName: string;
  /** End of the last running or queued pass. */
  endsAt: string | null;
  offers: PlanOffer[];
  usage: Record<"agent_messages" | "cover_letters", QuotaResult>;
};

const toOffer = (p: {
  code: string;
  name: string;
  amount_fcfa: number;
  duration_days: number | null;
  limits: unknown;
}): PlanOffer => ({
  code: p.code as PlanCode,
  name: p.name,
  amountFcfa: p.amount_fcfa,
  durationDays: p.duration_days,
  limits: (p.limits ?? {}) as Record<string, number>,
});

export async function getBilling(db: Db, userId: string): Promise<Billing> {
  const now = new Date().toISOString();
  const [{ data: plans }, { data: subs }, agent, letters] = await Promise.all([
    db
      .from("plans")
      .select("code, name, amount_fcfa, duration_days, limits")
      .eq("active", true)
      .order("position"),
    db
      .from("subscriptions")
      .select("plan, starts_at, ends_at")
      .eq("user_id", userId)
      .gt("ends_at", now)
      .order("ends_at", { ascending: false }),
    checkQuota(db, "agent_messages", true),
    checkQuota(db, "cover_letters", true),
  ]);
  const offers = (plans ?? []).map(toOffer);
  const running = (subs ?? []).find((s) => s.starts_at <= now) ?? null;
  const code = (running?.plan ?? "free") as PlanCode;
  return {
    plan: code,
    planName: offers.find((o) => o.code === code)?.name ?? "Gratuit",
    endsAt: subs?.[0]?.ends_at ?? null,
    offers,
    usage: { agent_messages: agent, cover_letters: letters },
  };
}

/** Short French summary of what a plan gives, from its limits. */
export function planSummary(offer: PlanOffer): string {
  if (offer.code === "free") {
    const parts = [
      offer.limits.matches_per_week
        ? `${offer.limits.matches_per_week} offres / semaine`
        : null,
      offer.limits.cover_letters_per_month
        ? `${offer.limits.cover_letters_per_month} lettres / mois`
        : null,
    ].filter(Boolean);
    return parts.join(" · ");
  }
  return offer.durationDays && offer.durationDays <= 7
    ? "Tout illimité pendant une semaine"
    : `Illimité ${offer.durationDays ?? 30} jours + simulation d’entretien + suivi`;
}
