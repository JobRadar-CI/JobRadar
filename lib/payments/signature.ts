import { createHmac, timingSafeEqual } from "node:crypto";

/** Webhook secret of the payment provider; at least 16 characters, like CRON_SECRET. */
export function webhookSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const secret = env.PAYMENT_WEBHOOK_SECRET;
  return secret && secret.length >= 16 ? secret : null;
}

export function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

/** Constant-time comparison of the received signature with the expected one. */
export function verifySignature(
  body: string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const expected = Buffer.from(sign(body, secret), "hex");
  const received = Buffer.from(signature, "hex");
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

/**
 * The notification URL handed to the provider carries `?cle=<PAYMENT_WEBHOOK_SECRET>`.
 * When the secret is set, a notification without the right key is refused.
 */
export function webhookKeyMatches(
  key: string | null,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const secret = webhookSecret(env);
  if (!secret) return true;
  if (!key) return false;
  const a = Buffer.from(sign(key, secret), "hex");
  const b = Buffer.from(sign(secret, secret), "hex");
  return timingSafeEqual(a, b);
}
