import Link from "next/link";
import { Bell } from "lucide-react";
import { AppBadge } from "@/components/features/pwa/AppBadge";

/** Bell opening the notification centre. The unread badge arrives with M6. */
export function NotificationBell({ unread = 0 }: { unread?: number }) {
  const label = unread
    ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}`
    : "Notifications";
  return (
    <Link
      href="/notifications"
      aria-label={label}
      className="relative inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-navy transition-transform duration-150 ease-soft active:scale-[0.97]"
    >
      <Bell aria-hidden="true" size={22} />
      <AppBadge count={unread} />
      {unread ? (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs font-bold text-white"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
