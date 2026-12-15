import { Chip } from "@/components/ui/Chip";
import { JOB_STATUS } from "@/lib/recruiters/jobs-schema";

export function JobStatusChip({
  status,
  expired,
}: {
  status: string;
  expired?: boolean;
}) {
  if (expired) return <Chip tone="neutral">Expirée</Chip>;
  const s = JOB_STATUS[status] ?? JOB_STATUS.draft!;
  return <Chip tone={s.tone}>{s.label}</Chip>;
}
