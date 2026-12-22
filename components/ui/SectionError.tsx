"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/observability/client";

/** Error inside a signed-in area: the navigation stays, the screen offers a retry. */
export function SectionError({
  error,
  reset,
  home,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  home: string;
}) {
  useEffect(() => reportClientError(error), [error]);
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 pt-16 text-center"
    >
      <h1 className="font-display text-2xl font-extrabold text-navy">
        Cet écran ne s’est pas chargé
      </h1>
      <p className="text-muted">
        Vérifie ta connexion, puis réessaie. Tes informations sont conservées.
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
          href={home}
          className="inline-flex min-h-12 items-center rounded-full border-2 border-navy px-6 font-bold text-navy"
        >
          Retour à l’accueil
        </Link>
      </div>
    </div>
  );
}
