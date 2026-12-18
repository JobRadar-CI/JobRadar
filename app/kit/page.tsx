import type { Metadata } from "next";
import { KitShowcase } from "@/components/features/kit/KitShowcase";

export const metadata: Metadata = {
  title: "Composants",
  robots: { index: false, follow: false },
};

export default function KitPage() {
  return <KitShowcase />;
}
