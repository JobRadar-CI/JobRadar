"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-reads the page every few seconds while a payment is being checked (stops after 2 min). */
export function AutoRefresh({ every = 4000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    let runs = 0;
    const id = window.setInterval(() => {
      runs += 1;
      if (runs * every > 120_000) window.clearInterval(id);
      else router.refresh();
    }, every);
    return () => window.clearInterval(id);
  }, [router, every]);
  return null;
}
