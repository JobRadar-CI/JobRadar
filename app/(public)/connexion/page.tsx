import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Connexion" };

export default function Page() {
  return (
    <ComingSoon title="Connexion">
      La connexion par code arrive très bientôt.
    </ComingSoon>
  );
}
