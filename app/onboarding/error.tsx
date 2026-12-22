"use client";

import { SectionError } from "@/components/ui/SectionError";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <SectionError error={error} reset={reset} home="/accueil" />;
}
