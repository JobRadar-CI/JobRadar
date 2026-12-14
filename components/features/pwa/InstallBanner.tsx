"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useState } from "react";
import { RadarMark } from "@/components/ui/Logo";
import { canShowAgain, INSTALL_KEYS } from "@/lib/pwa/install";
import {
  promptInstall,
  safeGet,
  safeSet,
  useInstallState,
} from "./install-store";

/**
 * Public install banner (maquette 1, LANDING_PAGE §4.1). Android: the system install
 * window; iPhone: the /installer guide. Hidden in the installed app and for 7 days
 * after being closed.
 */
export function InstallBanner() {
  const state = useInstallState();
  const [closed, setClosed] = useState(false);
  const pathname = usePathname();
  if (
    !state.ready ||
    closed ||
    state.standalone ||
    state.installed ||
    pathname === "/installer" // the page already shows the method
  )
    return null;
  const closedAt = Number(safeGet(INSTALL_KEYS.bannerDismissed));
  if (!canShowAgain(closedAt > 0 ? closedAt : null)) return null;
  const ios = state.platform === "ios-safari" || state.platform === "ios-other";
  if (!state.canPrompt && !ios) return null;

  const close = () => {
    safeSet(INSTALL_KEYS.bannerDismissed, String(Date.now()));
    setClosed(true);
  };

  return (
    <aside
      aria-label="Installer l’application"
      className="animate-rise bg-navy text-white lg:hidden"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 py-2.5 pr-2 pl-4">
        <RadarMark size={38} />
        <div className="min-w-0 flex-1">
          <p className="font-display leading-tight font-bold">JobRadar</p>
          <p className="truncate text-sm text-white/80">
            Appli gratuite · 1 Mo
          </p>
        </div>
        {state.canPrompt ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="min-h-11 rounded-full bg-mint px-4 text-sm font-extrabold tracking-wide text-navy uppercase transition-transform duration-150 ease-soft active:scale-[0.97]"
          >
            Installer
          </button>
        ) : (
          <Link
            href="/installer"
            className="inline-flex min-h-11 items-center rounded-full bg-mint px-4 text-sm font-extrabold tracking-wide text-navy uppercase transition-transform duration-150 ease-soft active:scale-[0.97]"
          >
            Installer
          </Link>
        )}
        <button
          type="button"
          onClick={close}
          aria-label="Masquer"
          className="grid size-11 place-items-center rounded-full text-white/70 hover:text-white"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>
    </aside>
  );
}
