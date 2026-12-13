import { cn } from "@/lib/ui/cn";

type Tone = "dark" | "light";

/** Radar mark: three rings, a needle and a blip on a rounded tile. */
export function RadarMark({
  size = 40,
  tone = "dark",
  className,
}: {
  size?: number;
  tone?: Tone;
  className?: string;
}) {
  const tile = tone === "dark" ? "#081D35" : "#F5F7FA";
  const ring = tone === "dark" ? "#27D9A0" : "#081D35";
  const blip = tone === "dark" ? "#FFFFFF" : "#27D9A0";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill={tile} />
      <g fill="none" stroke={ring} strokeWidth="3.5" strokeLinecap="round">
        <circle cx="32" cy="32" r="21" />
        <circle cx="32" cy="32" r="13.5" opacity="0.85" />
        <circle cx="32" cy="32" r="6" opacity="0.7" />
        <path d="M32 32 L47 17" />
      </g>
      <circle cx="41" cy="23" r="3.6" fill={blip} />
    </svg>
  );
}

/** Full logo: mark + "Job" + "Radar" wordmark. */
export function Wordmark({
  onDark = false,
  size = 36,
  className,
  textClassName = "text-[22px]",
}: {
  onDark?: boolean;
  size?: number;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <RadarMark size={size} />
      <span
        className={cn(
          "font-display leading-none font-extrabold tracking-tight",
          textClassName,
          onDark ? "text-white" : "text-navy",
        )}
      >
        Job
        <span className={onDark ? "text-mint" : "text-mint-600"}>Radar</span>
      </span>
    </span>
  );
}
