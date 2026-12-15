/* eslint-disable @next/next/no-img-element -- public Supabase logos, small and already sized */
import { cn } from "@/lib/ui/cn";

/** Company logo, or its initials on navy when there is none. */
export function CompanyLogo({
  name,
  url,
  size = 56,
  className,
}: {
  name: string;
  url: string | null;
  size?: number;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return url ? (
    <img
      src={url}
      alt={`Logo de ${name}`}
      width={size}
      height={size}
      loading="lazy"
      className={cn(
        "shrink-0 rounded-card border border-line bg-white object-contain",
        className,
      )}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-card bg-navy font-display font-extrabold text-mint",
        className,
      )}
      style={{ width: size, height: size, fontSize: size / 2.6 }}
    >
      {initials}
    </span>
  );
}
