"use client";

import { RadarMark } from "@/components/ui/Logo";

export default function RecruiterError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <RadarMark size={48} />
      <h1 className="font-display text-2xl font-extrabold text-navy">
        Oups, ça n’a pas marché
      </h1>
      <p className="text-muted">
        Un souci de notre côté. Réessaie dans un instant.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-12 items-center rounded-full bg-navy px-6 font-bold text-white"
      >
        Réessayer
      </button>
    </div>
  );
}
