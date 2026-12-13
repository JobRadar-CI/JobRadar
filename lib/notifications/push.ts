import webpush from "web-push";

/**
 * Web Push with VAPID keys (CLAUDE.md §14). The push services (Google, Mozilla, Apple)
 * are free and need no account: only a key pair, generated once and kept in env vars.
 */
export type PushConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

export function pushConfig(
  env: Record<string, string | undefined> = process.env,
): PushConfig | null {
  const publicKey = env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  const subject =
    env.VAPID_SUBJECT || env.NEXT_PUBLIC_APP_URL || "https://jobradar.app";
  return { publicKey, privateKey, subject };
}

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = {
  title: string;
  body: string;
  url: string;
  tag: string;
};
/** "gone": the browser withdrew the permission or the device is gone; delete it. */
export type PushOutcome = "sent" | "gone" | "error";

export async function sendPush(
  config: PushConfig,
  target: PushTarget,
  message: PushMessage,
): Promise<PushOutcome> {
  try {
    await webpush.sendNotification(
      {
        endpoint: target.endpoint,
        keys: { p256dh: target.p256dh, auth: target.auth },
      },
      JSON.stringify(message),
      {
        vapidDetails: config,
        TTL: 12 * 3600,
        urgency: "normal",
        topic: message.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "-"),
      },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.warn(`[push] send failed status=${status ?? "none"}`);
    return "error";
  }
}
