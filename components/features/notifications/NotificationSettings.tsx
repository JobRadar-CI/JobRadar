"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Bell, BellOff, Send } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestNotification,
  updateNotificationPrefs,
} from "@/lib/notifications/actions";
import { cn } from "@/lib/ui/cn";

type Prefs = {
  notify_new_jobs: boolean;
  notify_reminders: boolean;
  notify_email: boolean;
};
type PushState =
  "checking" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function keyToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function currentSubscription() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

/** Notification settings (CLAUDE.md §14): explicit consent, one switch per kind. */
export function NotificationSettings({
  vapidKey,
  initial,
  emailReady,
}: {
  vapidKey: string | null;
  initial: Prefs;
  emailReady: boolean;
}) {
  const [push, setPush] = useState<PushState>("checking");
  const [prefs, setPrefs] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();

  useEffect(() => {
    (async () => {
      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      if (!supported) {
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        const installed = window.matchMedia(
          "(display-mode: standalone)",
        ).matches;
        setPush(ios && !installed ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setPush("denied");
      const sub = await Promise.race([
        currentSubscription(),
        new Promise<null>((r) => setTimeout(() => r(null), 3000)),
      ]).catch(() => null);
      setPush(sub && Notification.permission === "granted" ? "on" : "off");
    })();
  }, []);

  const enable = () =>
    start(async () => {
      if (!vapidKey) return;
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPush(permission === "denied" ? "denied" : "off");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyToBytes(vapidKey),
          }));
        const result = await savePushSubscription(sub.toJSON());
        if (!result.ok) {
          toast(result.message, "error");
          return;
        }
        setPush("on");
        toast("Notifications activées sur ce téléphone");
      } catch {
        toast("Ce navigateur n’a pas pu activer les notifications.", "error");
      }
    });

  const disable = () =>
    start(async () => {
      const sub = await currentSubscription().catch(() => null);
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe().catch(() => false);
      }
      setPush("off");
      toast("Notifications désactivées sur ce téléphone");
    });

  const test = () =>
    start(async () => {
      const result = await sendTestNotification();
      toast(
        result.ok ? (result.message ?? "Envoyée") : result.message,
        result.ok ? undefined : "error",
      );
    });

  const toggle = (key: keyof Prefs) =>
    start(async () => {
      const next = { ...prefs, [key]: !prefs[key] };
      setPrefs(next);
      const result = await updateNotificationPrefs({ [key]: next[key] });
      if (!result.ok) {
        setPrefs(prefs);
        toast(result.message, "error");
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-card border border-line bg-white p-4">
        <div className="flex items-start gap-3">
          {push === "on" ? (
            <Bell
              aria-hidden="true"
              size={24}
              className="mt-0.5 shrink-0 text-mint-700"
            />
          ) : (
            <BellOff
              aria-hidden="true"
              size={24}
              className="mt-0.5 shrink-0 text-muted"
            />
          )}
          <div>
            <h2 className="font-bold text-navy">
              Notifications sur ce téléphone
            </h2>
            <p className="text-muted" aria-live="polite">
              {!vapidKey
                ? "Les notifications arrivent très bientôt."
                : push === "checking"
                  ? "Vérification…"
                  : push === "on"
                    ? "Activées. Radar te prévient pour les meilleures offres et tes relances."
                    : push === "denied"
                      ? "Bloquées par ton navigateur. Autorise-les dans les réglages du site (icône à gauche de l’adresse), puis reviens ici."
                      : push === "ios-install"
                        ? "Sur iPhone (iOS 16.4 ou plus récent), les notifications marchent seulement dans l’appli installée : ajoute d’abord JobRadar à ton écran d’accueil, puis ouvre-le depuis l’icône."
                        : push === "unsupported"
                          ? "Ce navigateur ne permet pas les notifications. Essaie avec Chrome."
                          : "Désactivées. Active-les pour ne rater aucune offre à plus de 90 %."}
            </p>
          </div>
        </div>
        {push === "ios-install" ? (
          <Link
            href="/installer"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-navy px-6 font-bold text-white transition-transform active:scale-[0.97]"
          >
            Installer l’appli
          </Link>
        ) : null}
        {vapidKey && push === "off" ? (
          <button
            type="button"
            onClick={enable}
            disabled={pending}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-navy px-6 font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-60"
          >
            Activer les notifications
          </button>
        ) : null}
        {vapidKey && push === "on" ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={test}
              disabled={pending}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-navy bg-white px-5 font-bold text-navy disabled:opacity-60"
            >
              <Send aria-hidden="true" size={18} /> M’envoyer un test
            </button>
            <button
              type="button"
              onClick={disable}
              disabled={pending}
              className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-muted underline disabled:opacity-60"
            >
              Désactiver
            </button>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col rounded-card border border-line bg-white px-4 py-2">
        <h2 className="pt-2 pb-1 font-bold text-navy">
          Ce que tu veux recevoir
        </h2>
        <Switch
          label="Nouvelles offres à 90 % et plus"
          hint="Une seule notification à la fois, jamais la nuit."
          checked={prefs.notify_new_jobs}
          onChange={() => toggle("notify_new_jobs")}
          disabled={pending}
        />
        <Switch
          label="Rappels de relance"
          hint="5 jours après l’envoi d’une candidature, puis 7 jours après une relance."
          checked={prefs.notify_reminders}
          onChange={() => toggle("notify_reminders")}
          disabled={pending}
        />
        <Switch
          label="Résumé par e-mail"
          hint={
            emailReady
              ? "Les mêmes nouvelles, par e-mail."
              : "Bientôt disponible : aucun e-mail n’est encore envoyé."
          }
          checked={prefs.notify_email}
          onChange={() => toggle("notify_email")}
          disabled={pending || !emailReady}
        />
      </section>
    </div>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className="flex min-h-16 items-center justify-between gap-4 border-t border-line py-3 text-left first-of-type:border-t-0 disabled:opacity-60"
    >
      <span>
        <span className="block font-semibold text-navy">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors",
          checked ? "bg-mint-600" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform duration-150",
            checked && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}
