"use client";

import { useActionState, useState } from "react";
import { BookmarkPlus } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  saveFilter,
  type FilterFormState,
} from "@/lib/matching/saved-filters-actions";
import {
  ALERT_FREQUENCIES,
  SAVED_FILTERS_LIMIT_MESSAGE,
  type SavedFilterValues,
} from "@/lib/matching/saved-filters";

/** "Enregistrer ce filtre": opens a small form with a suggested name. */
export function SaveFilterForm({
  current,
  suggestion,
  full,
  max,
}: {
  current: SavedFilterValues;
  suggestion: string;
  full: boolean;
  max: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [state, save] = useActionState<FilterFormState, FormData>(saveFilter, {
    status: "idle",
  });
  const limitReached = full || (state.status === "error" && state.limit);

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-blue"
      >
        <BookmarkPlus aria-hidden="true" size={18} />
        Enregistrer ce filtre ou créer une alerte
      </button>
    );

  if (limitReached)
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-2 rounded-card bg-mint-100 p-3 text-navy"
      >
        <p>
          {state.status === "error"
            ? state.message
            : SAVED_FILTERS_LIMIT_MESSAGE(max === null ? null : String(max))}
        </p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/offres/filtres" variant="secondary" size="compact">
            Gérer mes filtres
          </ButtonLink>
          <ButtonLink href="/profil/abonnement" variant="ghost" size="compact">
            Voir les pass
          </ButtonLink>
        </div>
      </div>
    );

  return (
    <form
      action={save}
      className="flex flex-col gap-2 rounded-card border border-line bg-white p-3"
    >
      {Object.entries(current).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <label htmlFor="filtre-nom" className="text-sm font-semibold text-navy">
        Nom du filtre
      </label>
      <div className="flex gap-2">
        <input
          id="filtre-nom"
          name="name"
          defaultValue={suggestion}
          maxLength={40}
          required
          autoFocus
          className="min-h-11 w-full min-w-0 rounded-field border border-line bg-white px-3 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
        />
        <SubmitButton pendingLabel="…" className="shrink-0">
          Enregistrer
        </SubmitButton>
      </div>
      <label
        htmlFor="filtre-alerte"
        className="text-sm font-semibold text-navy"
      >
        M’alerter des nouvelles offres
      </label>
      <select
        id="filtre-alerte"
        name="alerte"
        defaultValue="daily"
        className="min-h-11 w-full rounded-field border border-line bg-white px-3 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
      >
        {Object.entries(ALERT_FREQUENCIES).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {state.status === "error" ? (
        <p role="alert" className="text-danger">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
