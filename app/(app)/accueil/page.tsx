import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Accueil" };

export default function Page() {
  return (
    <ComingSoon
      title="Ton tableau de bord arrive"
      backHref="/offres"
      backLabel="Voir les offres"
    >
      Tes nouvelles offres et ta prochaine action s’afficheront ici.
    </ComingSoon>
  );
}
