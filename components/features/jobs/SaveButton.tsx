"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { useToast } from "@/components/ui/Toast";
import { OFFLINE_REFRESH_EVENT } from "@/components/features/pwa/OfflineSync";
import { markUsefulAction } from "@/components/features/pwa/install-store";
import { setJobSaved } from "@/lib/matching/actions";
import { idbAvailable, queuePush } from "@/lib/offline/idb";
import { cn } from "@/lib/ui/cn";

/** Favourite toggle: shown at once (optimistic), then saved on the server (CLAUDE.md §20). */
export function SaveButton({
  jobId,
  saved,
  variant = "icon",
  className,
}: {
  jobId: string;
  saved: boolean;
  variant?: "icon" | "later";
  className?: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const toggle = () =>
    startTransition(async () => {
      const next = variant === "later" ? true : !optimistic;
      setOptimistic(next);
      // Without network: kept on the phone and sent as soon as the network is back.
      if (!navigator.onLine && idbAvailable()) {
        await queuePush({
          kind: "save-job",
          jobId,
          saved: next,
          at: Date.now(),
        });
        toast("Pas de réseau : ce sera enregistré dès ton retour en ligne.");
        return;
      }
      const result = await setJobSaved(jobId, next);
      if (!result.ok) toast(result.message, "error");
      else {
        window.dispatchEvent(new Event(OFFLINE_REFRESH_EVENT));
        if (next) markUsefulAction();
        toast(
          next
            ? "Offre gardée dans tes favoris"
            : "Offre retirée de tes favoris",
        );
      }
    });

  if (variant === "later") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={optimistic}
        className={cn(
          "inline-flex min-h-12 items-center justify-center rounded-full border-2 border-navy bg-white px-6 font-bold text-navy transition-transform duration-150 ease-soft active:scale-[0.97] disabled:opacity-60",
          className,
        )}
      >
        {optimistic ? "Gardée" : "Plus tard"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={optimistic}
      aria-label={
        optimistic ? "Retirer des favoris" : "Garder dans mes favoris"
      }
      className={cn(
        "grid size-11 place-items-center rounded-full text-navy transition-transform duration-150 ease-soft hover:bg-navy/5 active:scale-90",
        className,
      )}
    >
      <Heart
        aria-hidden="true"
        size={22}
        className={cn(
          "transition-colors",
          optimistic && "fill-danger text-danger",
        )}
      />
    </button>
  );
}
