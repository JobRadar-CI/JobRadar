import { getLiveAnnouncement } from "@/lib/announcements";
import { AnnouncementBanner } from "./AnnouncementBanner";

/** Server part: fetches the live announcement, renders nothing when there is none. */
export async function SiteAnnouncement() {
  const a = await getLiveAnnouncement();
  return a ? <AnnouncementBanner a={a} /> : null;
}
