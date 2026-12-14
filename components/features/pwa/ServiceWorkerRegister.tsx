"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { promptsForUpdate } from "@/lib/pwa/update";

const VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
let updateRequested = false;
let reloaded = false;

/**
 * Registers the service worker (production builds only) and, when a new version of
 * JobRadar is deployed, offers « Nouvelle version disponible · Mettre à jour » (M14).
 * The version in the URL makes each deployment install a fresh worker.
 */
export function ServiceWorkerRegister() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    // Reload only after « Mettre à jour »: on a first visit the new worker also takes
    // control, and reloading then would cut the user off in the middle of an action.
    const onControllerChange = () => {
      if (!updateRequested || reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );

    navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(VERSION)}`, { scope: "/" })
      .then((reg) => {
        const check = () => {
          if (promptsForUpdate(reg.waiting, navigator.serviceWorker.controller))
            setWaiting(reg.waiting);
        };
        check();
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed") check();
          });
        });
        // Long-lived app windows: look for a new version when coming back to it.
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") void reg.update();
        });
      })
      .catch(() => {
        // Installability is a progressive enhancement: ignore registration failures.
      });
    return () =>
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
  }, []);

  if (!waiting) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-6"
    >
      <div className="flex w-full max-w-md animate-rise items-center gap-3 rounded-card bg-navy py-2 pr-2 pl-4 text-white shadow-xl">
        <RefreshCw
          aria-hidden="true"
          size={20}
          className="shrink-0 text-mint"
        />
        <p className="min-w-0 flex-1 text-sm font-semibold">
          Nouvelle version disponible
        </p>
        <button
          type="button"
          onClick={() => {
            updateRequested = true;
            waiting.postMessage("skip-waiting");
          }}
          className="min-h-11 rounded-full bg-mint px-4 text-sm font-extrabold text-navy transition-transform duration-150 ease-soft active:scale-[0.97]"
        >
          Mettre à jour
        </button>
        <button
          type="button"
          onClick={() => setWaiting(null)}
          className="min-h-11 rounded-full px-3 text-sm font-semibold text-white/80"
        >
          Plus tard
        </button>
      </div>
    </div>
  );
}
