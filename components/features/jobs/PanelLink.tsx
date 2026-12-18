"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

const DESKTOP = "(min-width: 1024px)";

/**
 * Opens an offer (M12): its own page on phones, the right-hand panel of the list on
 * computers, so the list stays in place. Without JavaScript it is a plain link.
 */
export function PanelLink({
  panelHref,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { panelHref?: string }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (
          !panelHref ||
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          !window.matchMedia(DESKTOP).matches
        )
          return;
        e.preventDefault();
        router.push(panelHref, { scroll: false });
      }}
    />
  );
}
