import { cn } from "@/lib/ui/cn";

/** Segmented progress bar used during onboarding (current is 1-based). */
export function Stepper({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <div
      role="progressbar"
      aria-label="Progression"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-valuetext={`Étape ${current} sur ${total}`}
      className="flex gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors duration-200 ease-soft",
            i < current ? "bg-navy" : "bg-line",
          )}
        />
      ))}
    </div>
  );
}
