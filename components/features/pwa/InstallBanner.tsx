"use client";

import { Share, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { RadarMark } from "@/components/ui/Logo";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const noopSubscribe = () => () => {};

function isIosBrowser() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return /iphone|ipad|ipod/i.test(nav.userAgent) && !nav.standalone;
}

/**
 * Custom install banner (maquette 1): uses `beforeinstallprompt` on Android,
 * and shows "Ajouter à l'écran d'accueil" instructions on iPhone.
 */
export function InstallBanner() {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const ios = useSyncExternalStore(noopSubscribe, isIosBrowser, () => false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || (!promptEvent && !ios)) return null;

  const install = async () => {
    if (promptEvent) {
      await promptEvent.prompt().catch(() => {});
      setPromptEvent(null);
    } else {
      setShowIosHelp((open) => !open);
    }
  };

  return (
    <aside
      aria-label="Installer l’application"
      className="animate-rise bg-navy text-white"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 py-2.5 pr-2 pl-4">
        <RadarMark size={38} />
        <div className="min-w-0 flex-1">
          <p className="font-display leading-tight font-bold">JobRadar</p>
          <p className="truncate text-sm text-white/80">
            Ton coach emploi IA · gratuit
          </p>
        </div>
        <button
          type="button"
          onClick={install}
          aria-expanded={promptEvent ? undefined : showIosHelp}
          className="min-h-11 rounded-full bg-mint px-4 text-sm font-extrabold tracking-wide text-navy uppercase transition-transform duration-150 ease-soft active:scale-[0.97]"
        >
          Installer
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Masquer"
          className="grid size-11 place-items-center rounded-full text-white/70 hover:text-white"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>
      {showIosHelp ? (
        <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-white/90">
          Sur iPhone : touche{" "}
          <Share
            aria-label="Partager"
            size={16}
            className="inline align-text-bottom"
          />{" "}
          en bas de Safari, puis « Sur l’écran d’accueil ».
        </p>
      ) : null}
    </aside>
  );
}
