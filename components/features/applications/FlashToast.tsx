"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui/Toast";

/** Shows a confirmation once after a redirect (e.g. "?ok=envoyee"). */
export function FlashToast({ message }: { message: string }) {
  const toast = useToast();
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    toast(message);
    const url = new URL(window.location.href);
    url.searchParams.delete("ok");
    window.history.replaceState(null, "", url);
  }, [message, toast]);
  return null;
}
