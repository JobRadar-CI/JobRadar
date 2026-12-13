import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

/** Placeholder for screens delivered in a later lot. */
export function ComingSoon({
  title,
  children,
  backHref = "/",
  backLabel = "Retour à l’accueil",
}: {
  title: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <EmptyState
        title={title}
        action={
          <ButtonLink href={backHref} variant="secondary">
            {backLabel}
          </ButtonLink>
        }
      >
        {children}
      </EmptyState>
    </div>
  );
}
