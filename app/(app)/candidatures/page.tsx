import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Candidatures" };

export default function Page() {
  return (
    <ComingSoon
      title="Aucune candidature pour l’instant"
      backHref="/offres"
      backLabel="Voir les offres"
    >
      Prépare ta première candidature depuis une offre : elle apparaîtra ici.
    </ComingSoon>
  );
}
