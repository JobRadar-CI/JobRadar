"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RadarMark } from "./Logo";
import { hideFab } from "@/lib/ui/fab";
import { openRadarPanel } from "@/lib/ui/radar-panel";
import { cn } from "@/lib/ui/cn";

/**
 * Floating "Demander à Radar" button, above the tab bar. On phones it opens the chat
 * and hides where it would cover the screen's main action; on computers it opens Radar
 * beside the current screen, from everywhere but the chat itself (M12).
 */
export function Fab() {
  const pathname = usePathname();
  if (pathname.startsWith("/radar")) return null;
  const phoneHidden = hideFab(pathname);
  return (
    <Link
      href="/radar"
      onClick={(e) => {
        if (openRadarPanel()) e.preventDefault();
      }}
      className={cn(
        "fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 min-h-12 items-center gap-2",
        "rounded-full bg-navy py-2 pr-5 pl-2 font-bold text-white shadow-lg shadow-navy/25",
        "transition-transform duration-150 ease-soft active:scale-[0.97] lg:right-8 lg:bottom-8 lg:inline-flex",
        phoneHidden ? "hidden" : "inline-flex",
      )}
    >
      <RadarMark size={32} />
      Demander à Radar
    </Link>
  );
}
