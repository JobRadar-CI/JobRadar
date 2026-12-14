"use client";

import { useSyncExternalStore } from "react";
import { detectPlatform, INSTALL_KEYS, type Platform } from "@/lib/pwa/install";

/**
 * One shared store for the install state (M14). Android sends `beforeinstallprompt`
 * once, possibly before any banner is on screen: it is kept here until used.
 */
export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let started = false;

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // our own invitation, at the right moment
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    safeSet(INSTALL_KEYS.installed, "1");
    emit();
  });
  window
    .matchMedia?.("(display-mode: standalone)")
    .addEventListener?.("change", emit);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode: the invitation may simply come back.
  }
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches === true
  );
}

/** Marks a first useful action (CV refait, offer kept): the invitation may now appear. */
export function markUsefulAction() {
  if (typeof window === "undefined") return;
  if (!safeGet(INSTALL_KEYS.usefulAction)) {
    safeSet(INSTALL_KEYS.usefulAction, String(Date.now()));
    emit();
  }
}

export function noteInviteShown() {
  safeSet(INSTALL_KEYS.lastShown, String(Date.now()));
}

/** Opens Android's install window; true when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = deferred;
  if (!event) return false;
  deferred = null;
  emit();
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === "accepted") safeSet(INSTALL_KEYS.installed, "1");
    return choice.outcome === "accepted";
  } catch {
    return false;
  }
}

type Snapshot = {
  ready: boolean;
  platform: Platform;
  standalone: boolean;
  canPrompt: boolean;
  installed: boolean;
  usefulAction: boolean;
  lastShownAt: number | null;
};

const SERVER: Snapshot = {
  ready: false,
  platform: "other",
  standalone: false,
  canPrompt: false,
  installed: false,
  usefulAction: false,
  lastShownAt: null,
};
let cache: Snapshot = SERVER;

function snapshot(): Snapshot {
  const shown = Number(safeGet(INSTALL_KEYS.lastShown));
  const next: Snapshot = {
    ready: true,
    platform: detectPlatform(navigator.userAgent, navigator.maxTouchPoints),
    standalone: isStandalone(),
    canPrompt: deferred !== null,
    installed: safeGet(INSTALL_KEYS.installed) === "1",
    usefulAction: safeGet(INSTALL_KEYS.usefulAction) !== null,
    lastShownAt: Number.isFinite(shown) && shown > 0 ? shown : null,
  };
  // Same object while nothing changed (useSyncExternalStore needs a stable snapshot).
  const same = (Object.keys(next) as (keyof Snapshot)[]).every(
    (k) => next[k] === cache[k],
  );
  if (!same) cache = next;
  return cache;
}

export function useInstallState(): Snapshot {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER);
}

/** Mounted once in the root layout so the Android event is never missed. */
export function InstallCapture() {
  useSyncExternalStore(
    subscribe,
    () => 0,
    () => 0,
  );
  return null;
}
