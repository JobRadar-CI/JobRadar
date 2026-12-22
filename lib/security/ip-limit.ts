import { headers } from "next/headers";

/**
 * Limits for visitors who are not signed in. Counted in memory, so per server
 * instance: it slows down a script, it is not a firewall. Supabase Auth keeps its
 * own limits on top. Signed-in users are limited in the database (rate-limit.ts).
 */
const hits = new Map<string, number[]>();
const MAX_KEYS = 5000;

export function withinWindow(
  key: string,
  max: number,
  windowSeconds: number,
  now = Date.now(),
): boolean {
  const since = now - windowSeconds * 1000;
  const recent = (hits.get(key) ?? []).filter((t) => t > since);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  if (hits.size > MAX_KEYS) hits.delete(hits.keys().next().value as string);
  return true;
}

/** Address of the caller, as given by the hosting platform. */
export function ipFrom(h: Headers): string {
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

export async function callerIp(): Promise<string> {
  return ipFrom(await headers());
}
