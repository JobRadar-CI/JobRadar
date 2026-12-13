import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Espace recruteurs" };

export default function Page() {
  return (
    <ComingSoon title="Espace recruteurs">
      Bientôt, tu pourras publier tes offres et recevoir des candidatures
      préparées.
    </ComingSoon>
  );
}
