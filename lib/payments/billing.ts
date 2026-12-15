import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";
import type { SheetOffer } from "./paywall";

type Db = SupabaseClient<Database>;
const DAY = 86_400_000;

export type PlanCode = "free" | "week" | "month";

export type PlanOffer = {
  code: PlanCode;
  name: string;
  amountFcfa: number;
  durationDays: number | null;
  limits: Record<string, number>;
  tagline: string | null;
  features: PlanFeature[];
  highlight: boolean;
};

export type PlanFeature = { label: string; value: string };

const featuresSchema = z
  .array(z.object({ label: z.string().min(1), value: z.string().min(1) }))
  .catch([]);

export type QuotaKind =
  | "agent_messages"
  | "cover_letters"
  | "cv_generations"
  | "matches_viewed"
  | "external_offers"
  | "interview_feedback";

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
  usage: Record<QuotaKind, QuotaResult>;
};

const toOffer = (p: {
  code: string;
  name: string;
  amount_fcfa: number;
  duration_days: number | null;
  limits: unknown;
  tagline: string | null;
  features: unknown;
  highlight: boolean;
}): PlanOffer => ({
  code: p.code as PlanCode,
  name: p.name,
  amountFcfa: p.amount_fcfa,
  durationDays: p.duration_days,
  limits: (p.limits ?? {}) as Record<string, number>,
  tagline: p.tagline,
  features: featuresSchema.parse(p.features),
  highlight: p.highlight,
});

export async function getBilling(db: Db, userId: string): Promise<Billing> {
  const now = new Date().toISOString();
  const [
    { data: plans },
    { data: subs },
    agent,
    letters,
    cvs,
    matches,
    external,
    interviews,
  ] = await Promise.all([
    db
      .from("plans")
      .select(
        "code, name, amount_fcfa, duration_days, limits, tagline, features, highlight",
      )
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
    checkQuota(db, "cv_generations", true),
    checkQuota(db, "matches_viewed", true),
    checkQuota(db, "external_offers", true),
    checkQuota(db, "interview_feedback", true),
  ]);
  const offers = (plans ?? []).map(toOffer);
  const running = (subs ?? []).find((s) => s.starts_at <= now) ?? null;
  const code = (running?.plan ?? "free") as PlanCode;
  return {
    plan: code,
    planName: offers.find((o) => o.code === code)?.name ?? "Gratuit",
    endsAt: subs?.[0]?.ends_at ?? null,
    offers,
    usage: {
      agent_messages: agent,
      cover_letters: letters,
      cv_generations: cvs,
      matches_viewed: matches,
      external_offers: external,
      interview_feedback: interviews,
    },
  };
}

export type ComparisonRow = {
  label: string;
  /** One cell per plan, in the plans' order: the value, "oui" or null (not included). */
  cells: (string | null)[];
};

/** Comparison table built from every plan's feature list (any number of plans). */
export function comparisonRows(offers: PlanOffer[]): ComparisonRow[] {
  const labels: string[] = [];
  for (const offer of offers)
    for (const f of offer.features)
      if (!labels.includes(f.label)) labels.push(f.label);
  return labels.map((label) => ({
    label,
    cells: offers.map(
      (o) => o.features.find((f) => f.label === label)?.value ?? null,
    ),
  }));
}

/** The plan selected first: the highlighted one, else the cheapest paid one. */
export function defaultPlan(offers: PlanOffer[]): PlanOffer | null {
  const paid = offers.filter((o) => o.amountFcfa > 0);
  return paid.find((o) => o.highlight) ?? paid[0] ?? null;
}

/** Whole days left before a date (at least 1 while it is in the future). */
export function daysLeft(endsAt: Date, now = new Date()): number {
  const ms = endsAt.getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.max(1, Math.ceil(ms / DAY));
}

/** Where "Fermer" and "Continuer" go back to: an internal path only, never another site. */
export function returnPath(
  depuis: string | undefined | null,
  fallback = "/profil",
): string {
  if (!depuis || !/^\/(?!\/)[\w\-/.?=&%]*$/.test(depuis)) return fallback;
  if (depuis.startsWith("/profil/abonnement")) return fallback;
  return depuis;
}

export const fcfa = (n: number) =>
  n.toLocaleString("fr-FR").replace(/\s/g, " ");

/** "+225 07 •• •• •• 12": enough to recognise one's number, not to read it. */
export function maskPhone(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  const local = digits.startsWith("225") ? digits.slice(3) : digits;
  return `+225 ${local.slice(0, 2)} •• •• •• ${local.slice(-2)}`;
}

/** Paid plans for the upgrade sheet, from the plans table. */
export async function getSheetOffers(db: Db): Promise<SheetOffer[]> {
  const { data } = await db
    .from("plans")
    .select("code, name, amount_fcfa, duration_days, tagline, highlight")
    .eq("active", true)
    .gt("amount_fcfa", 0)
    .order("position");
  return (data ?? []).map((p) => ({
    code: p.code,
    name: p.name,
    amountFcfa: p.amount_fcfa,
    durationDays: p.duration_days,
    tagline: p.tagline,
    highlight: p.highlight,
  }));
}
