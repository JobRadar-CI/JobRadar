"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { SavedFilter } from "@/lib/matching/queries";
import {
  deleteFilter,
  renameFilter,
  type FilterFormState,
} from "@/lib/matching/saved-filters-actions";
import { filterLabel, filtersHref } from "@/lib/matching/saved-filters";

/** One saved filter: open it, rename it, delete it. */
export function FilterRow({ filter }: { filter: SavedFilter }) {
  const [editing, setEditing] = useState(false);
  const [state, rename] = useActionState<FilterFormState, FormData>(
    renameFilter,
    {
      status: "idle",
    },
  );
  return (
    <li className="rounded-card border border-line bg-white p-4">
      {editing ? (
        <form action={rename} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={filter.id} />
          <label
            htmlFor={`nom-${filter.id}`}
            className="text-sm font-semibold text-navy"
          >
            Nouveau nom
          </label>
          <div className="flex gap-2">
            <input
              id={`nom-${filter.id}`}
              name="name"
              defaultValue={filter.name}
              maxLength={40}
              required
              autoFocus
              className="min-h-11 w-full min-w-0 rounded-field border border-line px-3 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
            />
            <SubmitButton pendingLabel="…" className="shrink-0">
              OK
            </SubmitButton>
          </div>
          {state.status === "error" ? (
            <p role="alert" className="text-danger">
              {state.message}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-11 self-start font-semibold text-muted"
          >
            Annuler
          </button>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <Link
            href={filtersHref(filter.filters)}
            className="flex min-h-11 min-w-0 flex-1 flex-col justify-center"
          >
            <span className="truncate font-semibold text-navy">
              {filter.name}
            </span>
            <span className="truncate text-sm text-muted">
              {filterLabel(filter.filters)}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Renommer ${filter.name}`}
            className="grid size-11 shrink-0 place-items-center rounded-full text-navy hover:bg-bg"
          >
            <Pencil aria-hidden="true" size={18} />
          </button>
          <form action={deleteFilter}>
            <input type="hidden" name="id" value={filter.id} />
            <button
              type="submit"
              aria-label={`Supprimer ${filter.name}`}
              className="grid size-11 shrink-0 place-items-center rounded-full text-danger hover:bg-danger-50"
            >
              <Trash2 aria-hidden="true" size={18} />
            </button>
          </form>
        </div>
      )}
    </li>
  );
}
