"use client";

import { LogOut } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth/actions";
import { removePushSubscription } from "@/lib/notifications/actions";
import { deleteOfflineData } from "@/lib/offline/idb";

/**
 * Sign-out that also cleans the phone: no notification for this account any more, and
 * the offline copy (saved offers, CV) is deleted. Matters on shared phones.
 */
export function SignOutButton() {
  const [pending, start] = useTransition();
  const onClick = () =>
    start(async () => {
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          await removePushSubscription(sub.endpoint);
          await sub.unsubscribe().catch(() => false);
        }
      } catch {
        // Cleaning is best effort: sign-out must always work.
      }
      await deleteOfflineData();
      await signOut();
    });

  return (
    <Button
      type="button"
      variant="secondary"
      block
      onClick={onClick}
      disabled={pending}
    >
      <LogOut aria-hidden="true" size={18} />
      {pending ? "Déconnexion…" : "Me déconnecter"}
    </Button>
  );
}
