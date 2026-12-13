import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Offres" };

export default function Page() {
  return (
    <ComingSoon
      title="Pas encore d’offre ?"
      backHref="/profil"
      backLabel="Compléter mon profil"
    >
      Complète ton profil : Radar te proposera chaque jour les offres qui te
      correspondent.
    </ComingSoon>
  );
}
