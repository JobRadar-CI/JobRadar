"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { RadarChat } from "@/components/features/radar/RadarChat";
import { RadarMark } from "@/components/ui/Logo";
import { Skeleton } from "@/components/ui/Skeleton";
import { loadRadarPanel, type RadarPanelData } from "@/lib/agent/panel-actions";
import { RADAR_SOON } from "@/lib/agent/copy";
import { OPEN_RADAR_EVENT } from "@/lib/ui/radar-panel";

/**
 * Radar beside the current screen on computers (M12): opened from the floating button,
 * it keeps the conversation while the person browses. Escape or the close button
 * closes it and gives the focus back.
 */
export function RadarPanel() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<RadarPanelData | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    if (opener.current instanceof HTMLElement) opener.current.focus();
  }, []);

  useEffect(() => {
    const onOpen = () => {
      opener.current = document.activeElement;
      setOpen(true);
      loadRadarPanel()
        .then(setData)
        .catch(() => setData({ status: "soon" }));
    };
    window.addEventListener(OPEN_RADAR_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_RADAR_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // The chat page itself needs no panel.
  if (!open || pathname.startsWith("/radar")) return null;

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-modal="false"
      aria-labelledby="radar-panel-title"
      className="fixed inset-y-0 right-0 z-40 hidden w-[420px] max-w-[90vw] flex-col border-l border-line bg-bg shadow-2xl shadow-navy/20 outline-none lg:flex animate-panel-in"
    >
      <header className="flex items-center gap-3 border-b border-line bg-white px-3 py-2">
        <RadarMark size={36} />
        <div className="flex-1">
          <h2
            id="radar-panel-title"
            className="leading-tight font-bold text-navy"
          >
            Radar
          </h2>
          <p className="text-sm text-muted">Ton coach emploi</p>
        </div>
        <Link
          href="/radar"
          onClick={() => setOpen(false)}
          aria-label="Ouvrir Radar en plein écran"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <Maximize2 aria-hidden="true" size={20} />
        </Link>
        <button
          type="button"
          onClick={close}
          aria-label="Fermer Radar"
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
        >
          <X aria-hidden="true" size={22} />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {data === null ? (
          <div className="flex flex-col gap-3 p-4" aria-busy="true">
            <Skeleton className="h-16 w-3/4" />
            <Skeleton className="h-12 w-2/3 self-end" />
            <Skeleton className="h-16 w-3/4" />
          </div>
        ) : data.status === "ok" ? (
          <RadarChat
            initial={data.history}
            context={{}}
            opener={null}
            offers={data.offers}
            starters={data.starters}
          />
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <RadarMark size={56} />
            <p className="font-display text-xl font-bold text-navy">
              {data.status === "soon" ? RADAR_SOON : "Connecte-toi d’abord"}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
