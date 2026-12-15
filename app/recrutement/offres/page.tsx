import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Offres" };

/** Placeholder until M5 (offer creation and publication). */
export default function RecruiterOffersPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-[26px] font-extrabold text-navy">
        Offres
      </h1>
      <EmptyState
        title="Pas encore d’offre"
        action={
          <ButtonLink href="/recrutement/entreprise" variant="secondary">
            Compléter mon entreprise
          </ButtonLink>
        }
      >
        La création et la publication d’offres arrivent très bientôt. En
        attendant, soigne la page de ton entreprise : c’est elle que les
        candidats verront.
      </EmptyState>
    </div>
  );
}
