"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import type { Announcement } from "@/lib/announcements";

const DISMISSED_KEY = "jr-announcement-dismissed";

const noSubscription = () => () => {};

function dismissedOnDevice(id: string): boolean {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === id;
  } catch {
    return false; // storage unavailable (private mode): keep the banner
  }
}

/**
 * Site-wide announcement (M10). Rendered on the server with the page; hidden on the
 * device once its end date is past or the person closes it (interface preference in
 * sessionStorage, no personal data).
 */
export function AnnouncementBanner({ a }: { a: Announcement }) {
  const [closed, setClosed] = useState(false);
  const hiddenOnDevice = useSyncExternalStore(
    noSubscription,
    () => new Date(a.endsAt).getTime() <= Date.now() || dismissedOnDevice(a.id),
    () => false,
  );

  if (closed || hiddenOnDevice) return null;
  const warn = a.tone === "warning";
  return (
    <div
      role="status"
      className={`border-b ${warn ? "border-warn bg-warn-50" : "border-mint-200 bg-mint-100"} text-navy`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
        <p className="flex-1 text-base">
          {a.message}
          {a.linkHref && a.linkLabel ? (
            <>
              {" "}
              <Link href={a.linkHref} className="font-semibold underline">
                {a.linkLabel}
              </Link>
            </>
          ) : null}
        </p>
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.setItem(DISMISSED_KEY, a.id);
            } catch {
              // ignore
            }
            setClosed(true);
          }}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/60"
          aria-label="Fermer l’annonce"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  );
}
