"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { JOB_SECTORS } from "@/lib/jobs/sectors";
import { CONTRACT_TYPES, EXPERIENCE_LEVELS } from "@/lib/jobs/types";
import {
  LEVEL_LABELS,
  SORTS,
  WORK_MODE_LABELS,
  type OfferFilterValues,
  type Sort,
} from "@/lib/matching/offer-filters";
import { cn } from "@/lib/ui/cn";

const field =
  "min-h-12 w-full rounded-field border border-line bg-white px-4 text-base text-navy focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none";
const label = "text-sm font-semibold text-navy";

const RECENT = [
  ["", "Toutes les dates"],
  ["24h", "Moins de 24 h"],
  ["7j", "Moins de 7 jours"],
  ["30j", "Moins de 30 jours"],
] as const;

/**
 * Full offer filters (M6, maquette m06-filtres) in a bottom sheet. It is a plain GET
 * form to /offres: the filters live in the URL, so "back" and reloads keep them.
 */
export function FilterSheet({
  current,
  sort,
  activeCount,
}: {
  current: OfferFilterValues;
  sort: Sort;
  activeCount: number;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const button = opener.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("select, input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold",
          activeCount
            ? "border-navy bg-navy text-white"
            : "border-line bg-white text-navy hover:border-navy",
        )}
      >
        <SlidersHorizontal aria-hidden="true" size={18} />
        Filtres{activeCount ? ` (${activeCount})` : ""}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center">
          <button
            type="button"
            aria-label="Fermer les filtres"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-navy/40"
          />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="filtres-titre"
            className="relative flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-[24px] bg-bg shadow-xl lg:rounded-[24px]"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2
                id="filtres-titre"
                className="font-display text-xl font-extrabold text-navy"
              >
                Filtres
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="inline-flex size-11 items-center justify-center rounded-full text-navy hover:bg-white"
              >
                <X aria-hidden="true" size={22} />
              </button>
            </div>
            <form
              action="/offres"
              method="get"
              onSubmit={(e) => {
                // Empty fields stay out of the URL.
                for (const el of Array.from(e.currentTarget.elements)) {
                  const input = el as HTMLInputElement;
                  if (input.name && !input.value) input.disabled = true;
                }
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              {current.q ? (
                <input type="hidden" name="q" value={current.q} />
              ) : null}
              <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>Contrat</span>
                    <select
                      name="contrat"
                      defaultValue={current.contrat ?? ""}
                      className={field}
                    >
                      <option value="">Tous les contrats</option>
                      {CONTRACT_TYPES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>Ville ou commune</span>
                    <input
                      name="ville"
                      defaultValue={current.ville ?? ""}
                      maxLength={60}
                      placeholder="Ex. Cocody, Bouaké"
                      className={field}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>
                      Salaire minimum (FCFA par mois)
                    </span>
                    <input
                      name="salaire"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={10_000_000}
                      step={10_000}
                      defaultValue={current.salaire ?? ""}
                      placeholder="Ex. 250000"
                      className={field}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>Date de publication</span>
                    <select
                      name="recent"
                      defaultValue={current.recent ?? ""}
                      className={field}
                    >
                      {RECENT.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>Lieu de travail</span>
                    <select
                      name="mode"
                      defaultValue={current.mode ?? ""}
                      className={field}
                    >
                      <option value="">Peu importe</option>
                      {Object.entries(WORK_MODE_LABELS).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className={label}>Niveau</span>
                    <select
                      name="niveau"
                      defaultValue={current.niveau ?? ""}
                      className={field}
                    >
                      <option value="">Tous les niveaux</option>
                      {EXPERIENCE_LEVELS.map((v) => (
                        <option key={v} value={v}>
                          {LEVEL_LABELS[v]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className={label}>Secteur</span>
                    <select
                      name="secteur"
                      defaultValue={current.secteur ?? ""}
                      className={field}
                    >
                      <option value="">Tous les secteurs</option>
                      {JOB_SECTORS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex min-h-11 items-center gap-3 text-navy">
                  <input
                    type="checkbox"
                    name="suspectes"
                    value="masquer"
                    defaultChecked={current.suspectes === "masquer"}
                    className="size-5 accent-navy"
                  />
                  Masquer les offres suspectes
                </label>

                <fieldset className="flex flex-col gap-2">
                  <legend className={cn(label, "mb-1")}>Trier par</legend>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(SORTS).map(([v, l]) => (
                      <label
                        key={v}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-semibold text-navy has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white"
                      >
                        <input
                          type="radio"
                          name="tri"
                          value={v === "pertinence" ? "" : v}
                          defaultChecked={sort === v}
                          className="sr-only"
                        />
                        {l}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
              <div className="flex items-center gap-3 border-t border-line bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:rounded-b-[24px]">
                <Link
                  href="/offres"
                  className="inline-flex min-h-11 items-center px-2 font-semibold text-blue"
                >
                  Tout effacer
                </Link>
                <button
                  type="submit"
                  className="ml-auto inline-flex min-h-12 items-center rounded-full bg-navy px-6 font-semibold text-white transition-transform duration-150 active:scale-[0.97]"
                >
                  Voir les offres
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
