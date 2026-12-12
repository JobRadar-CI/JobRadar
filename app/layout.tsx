import "../public/demo/style.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "JobRadar V2 · Espace candidat",
  description:
    "Démonstration interactive de recherche d’emploi en Côte d’Ivoire.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
