"use client";

import { useEffect, useState } from "react";
import { clampScore, easeOutCubic } from "@/lib/ui/score";
import { cn } from "@/lib/ui/cn";

const DURATION_MS = 700;

/** Circular score (0–100) that fills up from 0 on mount. */
export function ScoreRing({
  score,
  size = 64,
  className,
}: {
  score: number;
  size?: number;
  className?: string;
}) {
  const target = clampScore(score);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = reduce ? 1 : (now - start) / DURATION_MS;
      setValue(Math.round(target * easeOutCubic(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const ring = Math.max(5, Math.round(size / 11));
  return (
    <div
      role="img"
      aria-label={`Score ${target} sur 100`}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: `conic-gradient(var(--color-mint) ${value * 3.6}deg, var(--color-line) 0deg)`,
      }}
    >
      <span
        aria-hidden="true"
        className="grid place-items-center rounded-full bg-white font-display font-black text-navy tabular-nums"
        style={{
          width: size - ring * 2,
          height: size - ring * 2,
          fontSize: Math.round(size * 0.34),
        }}
      >
        {value}
      </span>
    </div>
  );
}
