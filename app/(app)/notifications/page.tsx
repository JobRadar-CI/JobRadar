import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Notifications" };

/** Notification centre. Filled by the alerts module (M6); empty for now. */
export default function NotificationsPage() {
  return (
    <div className="flex flex-col gap-5 px-4 pt-3">
      <h1 className="font-display text-[26px] leading-tight font-extrabold text-navy">
        Notifications
      </h1>
      <EmptyState
        title="Aucune notification pour l’instant"
        action={
          <ButtonLink href="/offres" variant="secondary">
            Voir les offres
          </ButtonLink>
        }
      >
        Tu verras ici les nouvelles offres à plus de 90, les relances à faire et
        les nouvelles de tes candidatures.
      </EmptyState>
    </div>
  );
}
