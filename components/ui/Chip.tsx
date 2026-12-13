import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export type ChipTone = "mint" | "dark" | "warn" | "danger" | "blue" | "neutral";

const tones: Record<ChipTone, string> = {
  mint: "bg-mint-100 text-mint-700",
  dark: "bg-navy text-white",
  warn: "bg-warn-50 text-[#9a5b00]",
  danger: "bg-danger-50 text-[#b3262b]",
  blue: "bg-blue-50 text-blue",
  neutral: "bg-white text-navy border border-line",
};

export function Chip({
  tone = "neutral",
  className,
  children,
}: {
  tone?: ChipTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center gap-1 rounded-full px-3 text-sm font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
