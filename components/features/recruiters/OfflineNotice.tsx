"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/lib/offline/use-online";

/** Discreet offline banner for the recruiter space (no offline copy there yet). */
export function OfflineNotice() {
  if (useOnline()) return null;
  return (
    <div
      role="status"
      className="sticky top-[env(safe-area-inset-top)] z-40 flex items-center justify-center gap-2 bg-navy px-4 py-2 text-sm text-white"
    >
      <WifiOff aria-hidden="true" size={16} />
      <span>
        Tu es hors ligne. Tes modifications seront possibles au retour du
        réseau.
      </span>
    </div>
  );
}
