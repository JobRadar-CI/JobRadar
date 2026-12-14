"use client";

import { useEffect } from "react";
import { WifiOff } from "lucide-react";
import { setJobSaved } from "@/lib/matching/actions";
import { useOnline } from "@/lib/offline/use-online";
import { idbAvailable, kvGet, kvSet, queueTakeAll } from "@/lib/offline/idb";
import {
  offlineSnapshotSchema,
  type OfflineSnapshot,
} from "@/lib/offline/snapshot";

const SNAPSHOT_KEY = "snapshot";
const REFRESH_MS = 15 * 60_000;
/** Other components ask for a fresh snapshot (e.g. after saving an offer). */
export const OFFLINE_REFRESH_EVENT = "jobradar:offline-refresh";

async function refreshSnapshot(force = false) {
  if (!idbAvailable() || !navigator.onLine) return;
  const current = await kvGet<OfflineSnapshot>(SNAPSHOT_KEY).catch(
    () => undefined,
  );
  if (
    !force &&
    current &&
    Date.now() - Date.parse(current.savedAt) < REFRESH_MS
  )
    return;
  const response = await fetch("/api/offline", { cache: "no-store" });
  if (!response.ok) return;
  const parsed = offlineSnapshotSchema.safeParse(await response.json());
  if (parsed.success) await kvSet(SNAPSHOT_KEY, parsed.data);
}

/** Replays the favourites changed without network, in order. */
async function replayQueue() {
  if (!idbAvailable() || !navigator.onLine) return 0;
  const actions = await queueTakeAll().catch(() => []);
  for (const action of actions) {
    if (action.kind === "save-job")
      await setJobSaved(action.jobId, action.saved).catch(() => null);
  }
  return actions.length;
}

/**
 * Keeps the offline copy up to date and shows a discreet banner without network
 * (CLAUDE.md §14 and §20). Mounted once in the signed-in layout.
 */
export function OfflineSync() {
  const offline = !useOnline();

  useEffect(() => {
    const sync = async (force = false) => {
      const replayed = await replayQueue();
      await refreshSnapshot(force || replayed > 0).catch(() => undefined);
    };
    const onOnline = () => void sync(true);
    const onRefresh = () => void sync(true);

    void sync();
    // After a new deployment, the service worker refreshes its copy of the offline page.
    navigator.serviceWorker?.ready
      .then((reg) => reg.active?.postMessage("refresh-offline"))
      .catch(() => undefined);

    window.addEventListener("online", onOnline);
    window.addEventListener(OFFLINE_REFRESH_EVENT, onRefresh);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener(OFFLINE_REFRESH_EVENT, onRefresh);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="sticky top-[env(safe-area-inset-top)] z-40 flex items-center justify-center gap-2 bg-navy px-4 py-2 text-sm text-white"
    >
      <WifiOff aria-hidden="true" size={16} />
      <span>
        Tu es hors ligne.{" "}
        <a href="/hors-ligne" className="font-semibold text-mint underline">
          Tes offres gardées et ton CV
        </a>{" "}
        restent consultables.
      </span>
    </div>
  );
}
