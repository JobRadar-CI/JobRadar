"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Opens the next screen after a moment, long enough to read the message. */
export function AutoContinue({
  href,
  delayMs = 4000,
}: {
  href: string;
  delayMs?: number;
}) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setTimeout(() => router.replace(href), delayMs);
    return () => window.clearTimeout(timer);
  }, [router, href, delayMs]);
  return null;
}
