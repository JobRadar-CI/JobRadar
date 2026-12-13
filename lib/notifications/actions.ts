"use server";

import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { pushConfig, sendPush } from "./push";

export type ActionResult =
  { ok: true; message?: string } | { ok: false; message: string };

const subscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(8).max(100),
  }),
});

const SESSION_EXPIRED: ActionResult = {
  ok: false,
  message: "Ta session a expiré. Reconnecte-toi.",
};

/** Registers this browser after the user accepted notifications. */
export async function savePushSubscription(
  input: unknown,
): Promise<ActionResult> {
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: "Ce navigateur n’a pas pu s’abonner." };
  const s = await userSession();
  if (!s) return SESSION_EXPIRED;
  const { error } = await s.db.rpc("save_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "54000"
          ? "Tu as déjà 10 appareils inscrits. Désactive-en un d’abord."
          : "Ça n’a pas marché. Réessaie.",
    };
  }
  return { ok: true };
}

/** Forgets this browser (notifications turned off, or sign-out). */
export async function removePushSubscription(
  endpoint: unknown,
): Promise<ActionResult> {
  const parsed = z.url().max(1000).safeParse(endpoint);
  if (!parsed.success) return { ok: true };
  const s = await userSession();
  if (!s) return SESSION_EXPIRED;
  await s.db.from("push_subscriptions").delete().eq("endpoint", parsed.data);
  return { ok: true };
}

const prefsSchema = z.object({
  notify_new_jobs: z.boolean(),
  notify_reminders: z.boolean(),
  notify_email: z.boolean(),
});

export async function updateNotificationPrefs(
  input: unknown,
): Promise<ActionResult> {
  const parsed = prefsSchema.partial().safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choix non valide." };
  const s = await userSession();
  if (!s) return SESSION_EXPIRED;
  const { error } = await s.db
    .from("profiles")
    .update(parsed.data)
    .eq("user_id", s.userId);
  return error
    ? { ok: false, message: "Ça n’a pas marché. Réessaie." }
    : { ok: true };
}

/** "Envoyer une notification de test" to the user's own devices. */
export async function sendTestNotification(): Promise<ActionResult> {
  const config = pushConfig();
  if (!config)
    return {
      ok: false,
      message: "Les notifications ne sont pas encore ouvertes.",
    };
  const s = await userSession();
  if (!s) return SESSION_EXPIRED;
  const { data: devices } = await s.db
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .limit(10);
  if (!devices?.length)
    return { ok: false, message: "Active d’abord les notifications." };
  let sent = 0;
  for (const device of devices) {
    const outcome = await sendPush(config, device, {
      title: "Radar est prêt 👋",
      body: "Tu recevras ici les nouvelles offres qui te correspondent et tes rappels de relance.",
      url: "/accueil",
      tag: "test",
    });
    if (outcome === "sent") sent++;
    if (outcome === "gone")
      await s.db.from("push_subscriptions").delete().eq("id", device.id);
  }
  return sent
    ? {
        ok: true,
        message: "Notification envoyée. Elle arrive dans quelques secondes.",
      }
    : {
        ok: false,
        message:
          "La notification n’est pas partie. Réactive les notifications.",
      };
}
