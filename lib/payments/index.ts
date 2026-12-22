import { createMoneyFusionProvider } from "./moneyfusion";
import { webhookSecret } from "./signature";
import type { PaymentProvider } from "./types";

type Env = Record<string, string | undefined>;

/**
 * Real providers, built from their environment variables. A provider whose
 * variables are missing is absent: nothing is sold, the pass page offers the
 * waiting list instead (« Paiement bientôt disponible »).
 */
const FACTORIES: Record<string, (env: Env) => PaymentProvider | null> = {
  moneyfusion: (env) => createMoneyFusionProvider(env),
};

/**
 * Payment provider from PAYMENT_PROVIDER. Without PAYMENT_WEBHOOK_SECRET nothing is
 * sold. Test providers are refused in production.
 */
export function paymentProvider(
  env: Env = process.env,
): PaymentProvider | null {
  if (!webhookSecret(env)) return null;
  const production = env.VERCEL_ENV === "production";
  const name = (env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  const provider = FACTORIES[name]?.(env) ?? null;
  if (!provider || (production && provider.test)) return null;
  return provider;
}
