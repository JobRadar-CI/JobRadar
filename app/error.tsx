"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RadarMark } from "@/components/ui/Logo";
import { reportClientError } from "@/lib/observability/client";

/** Friendly error screen (CLAUDE.md §20): a simple sentence and "Réessayer". */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <RadarMark size={56} />
      <h1 className="font-display text-2xl font-extrabold text-navy">
        Oups, ça n’a pas marché
      </h1>
      <p className="text-muted">
        Un souci de notre côté. Réessaie dans un instant ; si ça continue,
        reviens à l’accueil.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center rounded-full bg-navy px-6 font-bold text-white"
        >
          Réessayer
        </button>
        <Link
          href="/accueil"
          className="inline-flex min-h-12 items-center rounded-full border-2 border-navy px-6 font-bold text-navy"
        >
          Accueil
        </Link>
      </div>
      {error.digest ? (
        <p className="text-xs text-muted">Code : {error.digest}</p>
      ) : null}
    </main>
  );
}
