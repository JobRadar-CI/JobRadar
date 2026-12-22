import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import type { PaymentProvider } from "./types";

type Db = SupabaseClient<Database>;

export type WebhookOutcome =
  | "activated"
  | "already"
  | "failed"
  | "unchanged"
  | "pending"
  | "unknown"
  | "untrusted"
  | "amount_mismatch";

/**
 * Handles one notification: asks the provider for the real status, checks that the
 * transaction is ours (reference, origin, amount), then activates the pass
 * (idempotent, keyed on the unique provider_ref) or records the failure.
 * Runs with the service role, from the webhook only.
 */
export async function processNotification(
  provider: Pick<PaymentProvider, "verify" | "name">,
  db: Db,
  lookup: string,
  opts: { cancelled?: boolean } = {},
): Promise<WebhookOutcome> {
  const verified = await provider.verify(lookup, opts);
  if (verified.status === "pending") return "pending";
  const ref = verified.providerRef;
  if (!ref) return "unknown";
  if (!verified.trusted) return "untrusted";

  if (verified.status === "paid") {
    const { data: payment, error } = await db
      .from("payments")
      .select("amount_fcfa, provider")
      .eq("provider_ref", ref)
      .maybeSingle();
    if (error)
      throw new Error(`payment lookup failed: ${error.code ?? "unknown"}`);
    if (!payment) return "unknown";
    if (payment.provider !== provider.name) return "untrusted";
    if (
      verified.amountFcfa === null ||
      verified.amountFcfa < payment.amount_fcfa
    ) {
      return "amount_mismatch";
    }
  }

  const fn = verified.status === "paid" ? "activate_payment" : "fail_payment";
  const { data, error } = await db.rpc(fn, {
    p_provider_ref: ref,
    p_check: verified.check as Json,
  });
  if (error) throw new Error(`${fn} failed: ${error.code ?? "unknown"}`);
  return data as WebhookOutcome;
}
