"use client";

import { SectionError } from "@/components/ui/SectionError";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <SectionError reset={reset} home="/accueil" />;
}
