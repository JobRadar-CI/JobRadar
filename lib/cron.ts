import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Checks `Authorization: Bearer <CRON_SECRET>` (Supabase Cron and Vercel Cron both send it).
 * Returns false when the secret is not configured, so the route stays closed.
 */
export function isCronAuthorized(
  authorization: string | null,
  secret = process.env.CRON_SECRET,
): boolean {
  if (!secret || secret.length < 16 || !authorization) return false;
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}
