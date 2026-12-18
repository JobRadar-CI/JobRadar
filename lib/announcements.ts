import { publicDb } from "@/lib/public-db";

export type Announcement = {
  id: string;
  message: string;
  tone: "info" | "warning";
  linkHref: string | null;
  linkLabel: string | null;
  endsAt: string;
};

/**
 * The live announcement chosen in the back-office (M10 › Annonces), or null. Read
 * without cookies so public pages stay cacheable; the site works the same when the
 * database cannot be read.
 */
export async function getLiveAnnouncement(): Promise<Announcement | null> {
  const db = publicDb();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("announcements")
      .select("id, message, tone, link_href, link_label, ends_at")
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      message: data.message,
      tone: data.tone === "warning" ? "warning" : "info",
      linkHref: data.link_href,
      linkLabel: data.link_label,
      endsAt: data.ends_at,
    };
  } catch {
    return null;
  }
}
