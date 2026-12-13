"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RadarMark } from "./Logo";

/** Floating "Demander à Radar" button, above the tab bar (hidden in the chat itself). */
export function Fab() {
  const pathname = usePathname();
  // Hidden where it would cover the screen's own main action.
  if (
    pathname.startsWith("/radar") ||
    pathname.startsWith("/profil/abonnement")
  )
    return null;
  return (
    <Link
      href="/radar"
      className={
        "fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-12 items-center gap-2 " +
        "rounded-full bg-navy py-2 pr-5 pl-2 font-bold text-white shadow-lg shadow-navy/25 " +
        "transition-transform duration-150 ease-soft active:scale-[0.97] lg:right-8 lg:bottom-8"
      }
    >
      <RadarMark size={32} />
      Demander à Radar
    </Link>
  );
}
