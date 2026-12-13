import type { HTMLAttributes } from "react";
import { cn } from "@/lib/ui/cn";

type CardTone = "default" | "tip" | "dark";

const tones: Record<CardTone, string> = {
  default: "bg-white border border-line",
  tip: "bg-mint-100 border border-mint-200",
  dark: "bg-navy text-white",
};

export function Card({
  tone = "default",
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: CardTone }) {
  return (
    <div
      className={cn("rounded-card p-4", tones[tone], className)}
      {...props}
    />
  );
}
