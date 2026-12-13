"use client";

import { Share2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

/** Shares the offer page (WhatsApp, SMS… via the phone's share sheet), or copies its link. */
export function ShareButton({ title }: { title: string }) {
  const toast = useToast();
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `${title} · sur JobRadar`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Lien copié");
      }
    } catch {
      // The user closed the share sheet: nothing to do.
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      aria-label="Partager l’offre"
      className="grid size-11 place-items-center rounded-full text-navy transition-transform duration-150 ease-soft hover:bg-navy/5 active:scale-90"
    >
      <Share2 aria-hidden="true" size={21} />
    </button>
  );
}
