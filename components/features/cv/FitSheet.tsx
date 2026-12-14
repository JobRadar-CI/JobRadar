"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Shrinks a CV page (drawn at 1:1 in points) to the width of its container, so the
 * preview always shows the whole width of the page on a phone and on a computer.
 */
export function FitSheet({
  pageWidthPx,
  children,
  className,
  initialZoom = 0.42,
}: {
  pageWidthPx: number;
  children: ReactNode;
  className?: string;
  initialZoom?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(initialZoom);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setZoom(Math.min(1, el.clientWidth / pageWidthPx));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageWidthPx]);
  return (
    <div ref={box} className={className}>
      <div style={{ zoom }}>{children}</div>
    </div>
  );
}
