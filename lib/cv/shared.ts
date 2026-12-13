import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isCvTemplate, type CvTemplate } from "./pdf/format";
import { cvProfileSchema, type CvProfile } from "./schema";

export type SharedCv =
  | {
      status: "ok";
      profile: CvProfile;
      template: CvTemplate;
      expiresAt: string;
    }
  | { status: "expired" };

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32,80}$/);

/** A CV shared by link (/cv/[token]); unknown, revoked or expired links read as "expired". */
export async function getSharedCv(token: string): Promise<SharedCv> {
  if (!tokenSchema.safeParse(token).success) return { status: "expired" };
  const db = await createClient();
  if (!db) return { status: "expired" };
  const { data, error } = await db.rpc("shared_cv", { p_token: token });
  if (error || !data || typeof data !== "object" || Array.isArray(data))
    return { status: "expired" };
  const row = data as Record<string, unknown>;
  if (row.status !== "ok") return { status: "expired" };
  const profile = cvProfileSchema.safeParse(row.cv);
  if (!profile.success) return { status: "expired" };
  return {
    status: "ok",
    profile: profile.data,
    template: isCvTemplate(row.template) ? row.template : "clair",
    expiresAt: String(row.expires_at),
  };
}
