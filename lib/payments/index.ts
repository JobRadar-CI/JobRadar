import { demoProvider } from "./demo";
import type { PaymentProvider } from "./types";

/**
 * Payment provider from PAYMENT_PROVIDER. Default: the demo provider everywhere except
 * production, where a test checkout must never appear; production sells nothing until a
 * real provider is configured.
 *
 * CinetPay is not wired yet: its adapter will be written from the official documentation
 * once the merchant account (test keys) is opened (docs/PROGRESS.md).
 */
const PROVIDERS: Record<string, PaymentProvider> = { demo: demoProvider };

export function paymentProvider(
  env: Record<string, string | undefined> = process.env,
): PaymentProvider | null {
  const production = env.VERCEL_ENV === "production";
  const name = (env.PAYMENT_PROVIDER ?? (production ? "" : "demo"))
    .trim()
    .toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider || (production && provider.test)) return null;
  return provider;
}
