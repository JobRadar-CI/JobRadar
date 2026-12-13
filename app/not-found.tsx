import type { Metadata } from "next";
import Link from "next/link";
import { RadarMark } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <RadarMark size={56} />
      <h1 className="font-display text-2xl font-extrabold text-navy">
        Page introuvable
      </h1>
      <p className="text-muted">
        Cette page n’existe pas ou plus. L’offre a peut-être expiré.
      </p>
      <Link
        href="/accueil"
        className="inline-flex min-h-12 items-center rounded-full bg-navy px-6 font-bold text-white"
      >
        Retour à l’accueil
      </Link>
    </main>
  );
}
