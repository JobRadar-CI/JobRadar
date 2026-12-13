import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Radar" };

export default function Page() {
  return (
    <ComingSoon title="Radar arrive bientôt" backHref="/accueil">
      Tu pourras poser toutes tes questions à ton coach emploi.
    </ComingSoon>
  );
}
