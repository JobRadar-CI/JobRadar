import { BadgeCheck, Clock, XCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { Company } from "@/lib/recruiters/queries";
import { COMPANY_STATUS } from "@/lib/recruiters/schema";
import { cn } from "@/lib/ui/cn";

const ICONS = {
  pending: Clock,
  verified: BadgeCheck,
  rejected: XCircle,
} as const;

export function CompanyStatusBanner({ company }: { company: Company }) {
  const Icon = ICONS[company.status];
  const copy = COMPANY_STATUS[company.status];
  return (
    <Card
      role="status"
      tone={company.status === "verified" ? "tip" : "default"}
      className={cn(
        "flex gap-3",
        company.status === "pending" && "border-warn/40 bg-warn-50",
        company.status === "rejected" && "border-danger/30 bg-danger-50",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-6 shrink-0",
          company.status === "verified" && "text-mint-700",
          company.status === "pending" && "text-[#9a5b00]",
          company.status === "rejected" && "text-[#b3262b]",
        )}
      />
      <div>
        <p className="font-bold text-navy">{copy.label}</p>
        <p className="text-navy/80">{copy.text}</p>
        {company.status === "rejected" && company.rejectionReason ? (
          <p className="mt-1 text-navy/80">
            <span className="font-semibold">Motif :</span>{" "}
            {company.rejectionReason}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
