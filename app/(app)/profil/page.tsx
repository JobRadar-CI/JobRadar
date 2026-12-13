import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Profil" };

export default function Page() {
  return (
    <ComingSoon title="Ton profil" backHref="/accueil">
      Ton CV, ton abonnement et tes réglages seront ici.
    </ComingSoon>
  );
}
