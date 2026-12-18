import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type Db = SupabaseClient<Database>;

export type CenterNotification = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string | null;
  readAt: string | null;
  createdAt: string;
};

export type DayGroup = { label: string; items: CenterNotification[] };

/** How many notifications the centre shows (the cron removes them after 90 days). */
export const CENTER_LIMIT = 100;

/** In-app paths only: anything else (outside site, "//host", "/\host") is dropped. */
export function safeInAppUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith("/") || url.startsWith("//")) return null;
  if (url.startsWith("/\\") || url.length > 300) return null;
  return url;
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Groups notifications by day, newest first: "Aujourd’hui", "Hier", then the date.
 * Abidjan is on UTC all year, so UTC days are the user's days.
 */
export function groupByDay(
  items: CenterNotification[],
  now: Date = new Date(),
): DayGroup[] {
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  const format = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const groups: DayGroup[] = [];
  const sorted = [...items].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  for (const item of sorted) {
    const date = new Date(item.createdAt);
    const key = dayKey(date);
    const raw =
      key === today
        ? "Aujourd’hui"
        : key === yesterday
          ? "Hier"
          : format.format(date);
    const label = raw.charAt(0).toUpperCase() + raw.slice(1);
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

export async function listNotifications(
  db: Db,
  userId: string,
): Promise<CenterNotification[]> {
  const { data } = await db
    .from("notifications")
    .select("id, kind, title, body, url, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(CENTER_LIMIT);
  return (data ?? []).map((n) => ({
    id: n.id,
    kind: n.kind,
    title: n.title,
    body: n.body,
    url: safeInAppUrl(n.url),
    readAt: n.read_at,
    createdAt: n.created_at,
  }));
}

/** Unread count for the bell and the app icon badge. */
export async function unreadCount(db: Db, userId: string): Promise<number> {
  const { count } = await db
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}
