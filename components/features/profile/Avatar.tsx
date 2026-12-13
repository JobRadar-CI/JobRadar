/* eslint-disable @next/next/no-img-element -- short-lived signed URL from private storage */
import { initials } from "@/lib/profile/completeness";
import { cn } from "@/lib/ui/cn";

/** Profile photo, or the initials on navy when there is none. */
export function Avatar({
  name,
  url,
  size = 64,
  className,
}: {
  name: string | null | undefined;
  url: string | null;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size };
  if (url)
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        style={style}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.36 }}
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-navy font-display font-extrabold text-mint",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Thin progress bar with the percentage, used for the profile completeness. */
export function CompletenessBar({
  percent,
  className,
}: {
  percent: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        role="progressbar"
        aria-label="Profil complété"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 flex-1 overflow-hidden rounded-full bg-line"
      >
        <div
          className={cn(
            "h-full rounded-full",
            percent >= 80 ? "bg-mint" : "bg-warn",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-sm font-bold text-navy tabular-nums">
        {percent} %
      </span>
    </div>
  );
}
