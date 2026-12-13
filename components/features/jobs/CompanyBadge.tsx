import { companyColor, companyInitials } from "@/lib/jobs/display";
import { cn } from "@/lib/ui/cn";

/** Square badge with the company's initials (no logos: nothing is copied from sources). */
export function CompanyBadge({
  company,
  size = 48,
  className,
}: {
  company: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-[12px] font-display font-bold text-white",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: companyColor(company),
        fontSize: Math.round(size * 0.36),
      }}
    >
      {companyInitials(company)}
    </span>
  );
}
