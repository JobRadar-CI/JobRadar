import type { Metadata } from "next";
import { KitDemo } from "@/components/features/kit/KitDemo";

export const metadata: Metadata = {
  title: "Composants",
  robots: { index: false, follow: false },
};

export default function KitPage() {
  return <KitDemo />;
}
