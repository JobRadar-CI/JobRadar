import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/database.types";
import type { PaymentProvider } from "./types";

type Db = SupabaseClient<Database>;

export type WebhookOutcome =
  "activated" | "already" | "failed" | "unchanged" | "pending" | "unknown";

/**
 * Handles one checked notification: asks the provider for the real status, then
 * activates the pass (idempotent, keyed on the unique provider_ref) or records the
 * failure. Runs with the service role, from the webhook only.
 */
export async function processNotification(
  provider: Pick<PaymentProvider, "verify">,
  db: Db,
  providerRef: string,
): Promise<WebhookOutcome> {
  const { status, check } = await provider.verify(providerRef);
  if (status === "pending") return "pending";
  const fn = status === "paid" ? "activate_payment" : "fail_payment";
  const { data, error } = await db.rpc(fn, {
    p_provider_ref: providerRef,
    p_check: check as Json,
  });
  if (error) throw new Error(`${fn} failed: ${error.code ?? "unknown"}`);
  return data as WebhookOutcome;
}
