"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { canReload, isNewVersion, STALE_AFTER_MS } from "@/lib/pwa/update";

const VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
const CHECK_EVERY_MS = 2 * 60_000;

/**
 * Keeps an open JobRadar up to date (M14) without anything to press: the service worker
 * takes over as soon as a new one is installed, the page reloads by itself when a new
 * version is online, and data is read again when the user comes back to it.
 */
export function ServiceWorkerRegister() {
  const router = useRouter();
  const pathname = usePathname();
  const outdated = useRef(false);
  const touched = useRef(false);

  // A change of screen is a safe moment: nothing typed is left behind.
  useEffect(() => {
    touched.current = false;
    if (outdated.current) window.location.reload();
  }, [pathname]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    let hiddenAt: number | null = null;
    const touch = () => {
      touched.current = true;
    };
    const check = async () => {
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const { version } = (await response.json()) as { version?: unknown };
        if (isNewVersion(VERSION, version)) outdated.current = true;
      } catch {
        return; // offline: try again later
      }
      if (
        canReload({ outdated: outdated.current, touched: touched.current }) &&
        document.visibilityState === "visible"
      )
        window.location.reload();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt > STALE_AFTER_MS)
        router.refresh(); // fresh data, what is typed stays
      hiddenAt = null;
      void check();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, CHECK_EVERY_MS);
    const events = ["pointerdown", "keydown", "input"] as const;
    for (const name of events) document.addEventListener(name, touch, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", check);

    if ("serviceWorker" in navigator) {
      // Pages are read from the network first, so a new worker can take over at once.
      const activate = (worker: ServiceWorker | null) =>
        worker?.postMessage("skip-waiting");
      navigator.serviceWorker
        .register(`/sw.js?v=${encodeURIComponent(VERSION)}`, { scope: "/" })
        .then((reg) => {
          activate(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            worker?.addEventListener("statechange", () => {
              if (worker.state === "installed") activate(worker);
            });
          });
        })
        .catch(() => {
          // Installability is a progressive enhancement: ignore registration failures.
        });
    }
    return () => {
      window.clearInterval(timer);
      for (const name of events)
        document.removeEventListener(name, touch, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", check);
    };
  }, [router]);

  return null;
}
