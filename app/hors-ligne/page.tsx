import type { Metadata } from "next";
import { OfflineView } from "@/components/features/pwa/OfflineView";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false },
};

/**
 * Offline page (CLAUDE.md §14), stored by the service worker and shown when there is no
 * network. Static: everything personal is read from IndexedDB on the phone.
 */
export default function OfflinePage() {
  return <OfflineView />;
}
