import type { Metadata } from "next";
import { ComingSoon } from "@/components/features/ComingSoon";

export const metadata: Metadata = { title: "Créer mon compte" };

export default function Page() {
  return (
    <ComingSoon title="Créer mon compte">
      L’inscription par code WhatsApp ou SMS arrive très bientôt.
    </ComingSoon>
  );
}
