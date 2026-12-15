import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

/**
 * Reads a public web page for an external offer, with SSRF protection (CLAUDE.md §15):
 * http/https on the default ports only, no credentials in the link, every resolved
 * address checked at connection time (so a DNS answer cannot point to a private
 * network after the check), at most 3 redirects (each one checked again), a size cap
 * and a time limit. The page is data only: it is never executed nor trusted.
 */

export const FETCH_LIMITS = {
  maxBytes: 600_000,
  timeoutMs: 7_000,
  maxRedirects: 3,
} as const;

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  blocked.addSubnet(net, prefix, "ipv4");
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const)
  blocked.addSubnet(net, prefix, "ipv6");

/** True for loopback, private, link-local, shared, reserved and multicast addresses. */
export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return blocked.check(address, "ipv4");
  if (family === 6) {
    const lower = address.toLowerCase();
    // IPv4 written inside IPv6 (::ffff:10.0.0.1): judged as IPv4.
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return blocked.check(mapped[1]!, "ipv4");
    return blocked.check(lower, "ipv6");
  }
  return true;
}

/** Sites that hide their posts from robots: the user is asked to paste the text. */
const UNREADABLE_HOSTS = [
  "facebook.com",
  "fb.com",
  "fb.me",
  "fb.watch",
  "messenger.com",
  "instagram.com",
  "whatsapp.com",
  "wa.me",
  "tiktok.com",
  "linkedin.com",
  "lnkd.in",
  "x.com",
  "twitter.com",
  "t.me",
  "telegram.me",
];

export const isUnreadableHost = (host: string) => {
  const h = host.toLowerCase().replace(/\.$/, "");
  return UNREADABLE_HOSTS.some((d) => h === d || h.endsWith(`.${d}`));
};

export type UrlCheck =
  | { ok: true; url: URL }
  | { ok: false; reason: "invalid" | "blocked" | "social" };

/** Checks a link before any network access. */
export function checkUrl(raw: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return { ok: false, reason: "invalid" };
  if (url.username || url.password) return { ok: false, reason: "blocked" };
  if (url.port && url.port !== "80" && url.port !== "443")
    return { ok: false, reason: "blocked" };
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    /\.(localhost|local|internal|lan|home|corp|intranet)$/.test(host) ||
    (!host.includes(".") && !isIP(host))
  )
    return { ok: false, reason: "blocked" };
  if (isIP(host) && isBlockedAddress(host))
    return { ok: false, reason: "blocked" };
  if (isUnreadableHost(host)) return { ok: false, reason: "social" };
  return { ok: true, url };
}

/** DNS lookup that refuses any private address, used by the HTTP agent itself. */
export const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    const list = Array.isArray(addresses) ? addresses : [];
    if (!list.length || list.some((a) => isBlockedAddress(a.address))) {
      const refused = Object.assign(new Error("blocked address"), {
        code: "EBLOCKED",
      });
      return callback(refused, "", 4);
    }
    if ((options as { all?: boolean }).all)
      return (callback as unknown as (e: null, a: typeof list) => void)(
        null,
        list,
      );
    callback(null, list[0]!.address, list[0]!.family);
  });
};

export type FetchResult =
  | { ok: true; url: string; contentType: string; body: string }
  | {
      ok: false;
      reason:
        | "invalid"
        | "blocked"
        | "social"
        | "unreachable"
        | "too_big"
        | "not_text";
    };

function getOnce(url: URL): Promise<
  | {
      status: number;
      location: string | null;
      contentType: string;
      body: string;
    }
  | { error: "unreachable" | "too_big" | "blocked" }
> {
  return new Promise((resolve) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.request(
      url,
      {
        method: "GET",
        lookup: guardedLookup,
        timeout: FETCH_LIMITS.timeoutMs,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; JobRadar/1.0; offre externe)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
          "Accept-Language": "fr-FR,fr;q=0.9",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const location = response.headers.location ?? null;
        const contentType = String(response.headers["content-type"] ?? "");
        if (status >= 300 && status < 400) {
          response.resume();
          return resolve({ status, location, contentType, body: "" });
        }
        const declared = Number(response.headers["content-length"] ?? 0);
        if (declared > FETCH_LIMITS.maxBytes) {
          response.destroy();
          return resolve({ error: "too_big" });
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > FETCH_LIMITS.maxBytes) {
            response.destroy();
            resolve({ error: "too_big" });
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({
            status,
            location,
            contentType,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
        response.on("error", () => resolve({ error: "unreachable" }));
      },
    );
    const deadline = setTimeout(() => {
      request.destroy();
      resolve({ error: "unreachable" });
    }, FETCH_LIMITS.timeoutMs);
    request.on("timeout", () => request.destroy());
    request.on("error", (error: NodeJS.ErrnoException) =>
      resolve({ error: error.code === "EBLOCKED" ? "blocked" : "unreachable" }),
    );
    request.on("close", () => clearTimeout(deadline));
    request.end();
  });
}

export async function safeFetchText(raw: string): Promise<FetchResult> {
  let check = checkUrl(raw);
  for (let hop = 0; hop <= FETCH_LIMITS.maxRedirects; hop++) {
    if (!check.ok) return { ok: false, reason: check.reason };
    const result = await getOnce(check.url);
    if ("error" in result) return { ok: false, reason: result.error };
    if (result.status >= 300 && result.status < 400) {
      if (!result.location) return { ok: false, reason: "unreachable" };
      check = checkUrl(new URL(result.location, check.url).toString());
      continue;
    }
    if (result.status !== 200) return { ok: false, reason: "unreachable" };
    if (!/text\/html|application\/xhtml|text\/plain/i.test(result.contentType))
      return { ok: false, reason: "not_text" };
    return {
      ok: true,
      url: check.url.toString(),
      contentType: result.contentType,
      body: result.body,
    };
  }
  return { ok: false, reason: "unreachable" };
}
