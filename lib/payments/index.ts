import type { PaymentProvider } from "./types";

/**
 * Payment provider from PAYMENT_PROVIDER. Without a configured provider nothing is sold:
 * the pass page offers the waiting list instead (« Paiement bientôt disponible »).
 * Test providers are refused in production.
 *
 * CinetPay is not wired yet: its adapter will be written from the official documentation
 * once the merchant account (test keys) is opened (docs/PROGRESS.md).
 */
const PROVIDERS: Record<string, PaymentProvider> = {};

export function paymentProvider(
  env: Record<string, string | undefined> = process.env,
): PaymentProvider | null {
  const production = env.VERCEL_ENV === "production";
  const name = (env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider || (production && provider.test)) return null;
  return provider;
}
