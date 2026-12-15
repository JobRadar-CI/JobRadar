import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Candidats" };

/** Placeholder until the offers and applications modules. */
export default function RecruiterCandidatesPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-[26px] font-extrabold text-navy">
        Candidats
      </h1>
      <EmptyState title="Pas encore de candidat">
        Dès que tes offres seront publiées, les candidatures arriveront ici,
        triées par correspondance avec le poste.
      </EmptyState>
    </div>
  );
}
