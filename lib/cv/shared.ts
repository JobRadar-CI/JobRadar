import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { cvProfileSchema, type CvProfile } from "./schema";
import type { CvLook } from "./templates/input";

export type SharedCv =
  | {
      status: "ok";
      profile: CvProfile;
      look: CvLook;
      expiresAt: string;
    }
  | { status: "expired" };

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32,80}$/);
const strings = z.array(z.string()).nullable().catch(null);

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
    look: {
      template: typeof row.template === "string" ? row.template : null,
      // The photo is never part of a shared CV.
      style: { ...(row.style as object), photo: false },
      sectionOrder: strings.parse(row.section_order),
      hiddenSections: strings.parse(row.hidden_sections),
    },
    expiresAt: String(row.expires_at),
  };
}
