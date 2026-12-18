import { z } from "zod";

export const complianceSchema = z.object({
  users: z.number(),
  consent_ai: z.number(),
  consent_visibility: z.number(),
  deleted_30d: z.number(),
  deleted_total: z.number(),
  exported_30d: z.number(),
  cv_files: z.number(),
  push_devices: z.number(),
  push_users: z.number(),
  notify_new_jobs: z.number(),
  notify_reminders: z.number(),
  notify_email: z.number(),
  matches_notified_7d: z.number(),
  reminders_sent_7d: z.number(),
});
export type ComplianceStats = z.infer<typeof complianceSchema>;
