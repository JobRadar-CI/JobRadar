"use client";

import { useEffect } from "react";

/** Adds a light shadow to the sticky header after 8 px of scroll (LANDING_PAGE §4.2). */
export function StickyShadow({ targetId }: { targetId: string }) {
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const update = () => {
      el.dataset.scrolled = window.scrollY > 8 ? "true" : "false";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [targetId]);
  return null;
}
