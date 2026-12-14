"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RadarMark } from "@/components/ui/Logo";
import { shouldInvite } from "@/lib/pwa/install";
import { IosGuide } from "./IosGuide";
import {
  markUsefulAction,
  noteInviteShown,
  promptInstall,
  useInstallState,
} from "./install-store";

const PERKS = [
  "S’ouvre en un geste depuis ton écran d’accueil",
  "Tes offres gardées et ton CV, même sans réseau",
  "Une alerte quand une offre à 90+ arrive",
];

/**
 * Install invitation (maquettes m14-android-invite, m14-iphone-guide): a bottom sheet
 * after a first useful action, never inside the installed app, at most once a week.
 */
export function InstallInvite() {
  const state = useInstallState();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const eligible = state.ready && shouldInvite(state);

  useEffect(() => {
    if (!eligible || open) return;
    // Let the screen settle first: the invitation never interrupts an action.
    const timer = window.setTimeout(() => {
      noteInviteShown();
      setOpen(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [eligible, open]);

  useEffect(() => {
    if (!open) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || state.standalone) return null;
  const ios = state.platform === "ios-safari";

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center">
      <button
        type="button"
        aria-label="Fermer"
        tabIndex={-1}
        onClick={() => setOpen(false)}
        className="absolute inset-0 animate-page-in bg-navy/50"
      />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        tabIndex={-1}
        className="relative w-full max-w-lg animate-rise rounded-t-[24px] bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl outline-none lg:rounded-[24px]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line lg:hidden"
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <X aria-hidden="true" size={22} />
        </button>
        <div className="flex items-center gap-3 pr-10">
          <RadarMark size={52} />
          <div>
            <h2
              id="install-title"
              className="font-display text-xl leading-tight font-extrabold text-navy"
            >
              {ios
                ? "Ajoute JobRadar à ton iPhone"
                : "Installe l’appli JobRadar"}
            </h2>
            <p className="text-sm text-muted">Gratuit · moins de 1 Mo</p>
          </div>
        </div>
        {ios ? (
          <IosGuide className="mt-4" />
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-navy">
                <Check
                  aria-hidden="true"
                  size={20}
                  className="mt-0.5 shrink-0 text-mint-600"
                />
                {perk}
              </li>
            ))}
          </ul>
        )}
        {ios ? (
          <Button className="mt-5 w-full" onClick={() => setOpen(false)}>
            J’ai compris
          </Button>
        ) : (
          <Button
            className="mt-5 w-full"
            onClick={async () => {
              await promptInstall();
              setOpen(false);
            }}
          >
            Installer l’appli
          </Button>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-1 inline-flex min-h-11 w-full items-center justify-center font-semibold text-navy"
        >
          Plus tard
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Rendered on screens that follow a useful action (CV refait, offer kept). */
export function UsefulAction() {
  useEffect(() => {
    markUsefulAction();
  }, []);
  return null;
}
