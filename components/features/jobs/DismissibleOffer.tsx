"use client";

import { useState, useTransition, type ReactNode } from "react";
import { EyeOff, Undo2 } from "lucide-react";
import { dismissMatch, restoreMatch } from "@/lib/matching/actions";

const REASONS = [
  ["metier", "Pas mon métier"],
  ["ville", "Trop loin"],
  ["salaire", "Salaire trop bas"],
  ["contrat", "Pas le bon contrat"],
  ["deja", "Déjà postulé"],
  ["autre", "Autre raison"],
] as const;

type State = "shown" | "asking" | "hidden";

/**
 * "Pas pour moi" under an offer card (M6). The card disappears at once (optimistic);
 * "Annuler" brings it back. If saving fails, the card comes back with a message.
 */
export function DismissibleOffer({
  jobId,
  title,
  children,
}: {
  jobId: string;
  title: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>("shown");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const dismiss = (reason: string) => {
    setState("hidden");
    setError(null);
    startTransition(async () => {
      const result = await dismissMatch(jobId, reason);
      if (!result.ok) {
        setState("shown");
        setError(result.message);
      }
    });
  };
  const undo = () => {
    setState("shown");
    startTransition(async () => {
      const result = await restoreMatch(jobId);
      if (!result.ok) {
        setState("hidden");
        setError(result.message);
      }
    });
  };

  if (state === "hidden")
    return (
      <div
        role="status"
        className="flex min-h-11 items-center justify-between gap-3 rounded-card border border-dashed border-line bg-white px-4 py-2 text-muted"
      >
        <span>
          Offre masquée{error ? ` · ${error}` : ""}
          <span className="sr-only"> : {title}</span>
        </span>
        <button
          type="button"
          onClick={undo}
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-blue"
        >
          <Undo2 aria-hidden="true" size={16} />
          Annuler
        </button>
      </div>
    );

  return (
    <div className="flex flex-col gap-1">
      {children}
      {state === "asking" ? (
        <fieldset className="flex flex-col gap-2 rounded-card border border-line bg-white p-3">
          <legend className="sr-only">
            Pourquoi cette offre ne te va pas ?
          </legend>
          <p className="text-sm font-semibold text-navy" aria-hidden="true">
            Pourquoi cette offre ne te va pas ?
          </p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => dismiss(value)}
                className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[15px] font-semibold text-navy hover:border-navy"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setState("shown")}
              className="inline-flex min-h-11 items-center px-3 text-[15px] font-semibold text-muted"
            >
              Garder
            </button>
          </div>
        </fieldset>
      ) : (
        <div className="flex items-center justify-end gap-3">
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => setState("asking")}
            aria-label={`Pas pour moi : ${title}`}
            className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-muted hover:text-navy"
          >
            <EyeOff aria-hidden="true" size={16} />
            Pas pour moi
          </button>
        </div>
      )}
    </div>
  );
}
