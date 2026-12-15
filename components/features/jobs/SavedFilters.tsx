import Link from "next/link";
import { Bookmark, Settings2 } from "lucide-react";
import type { SavedFilter } from "@/lib/matching/queries";
import {
  filterLabel,
  filtersHref,
  hasFilters,
  type SavedFilterValues,
} from "@/lib/matching/saved-filters";
import { cn } from "@/lib/ui/cn";
import { SaveFilterForm } from "./SaveFilterForm";

const same = (a: SavedFilterValues, b: SavedFilterValues) =>
  filtersHref(a) === filtersHref(b);

/** "Mes filtres": one tap re-applies a saved search; the current one can be saved. */
export function SavedFilters({
  saved,
  current,
  max,
}: {
  saved: SavedFilter[];
  current: SavedFilterValues;
  max: number | null;
}) {
  const active = saved.find((f) => same(f.filters, current));
  const canSave = hasFilters(current) && !active;
  if (!saved.length && !canSave) return null;
  return (
    <div className="flex flex-col gap-2">
      {saved.length ? (
        <nav aria-label="Mes filtres" className="-mx-4 overflow-x-auto px-4">
          <ul className="flex items-center gap-2 whitespace-nowrap">
            {saved.map((f) => (
              <li key={f.id}>
                <Link
                  href={filtersHref(f.filters)}
                  replace
                  scroll={false}
                  aria-current={active?.id === f.id ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold",
                    active?.id === f.id
                      ? "border-mint-600 bg-mint-100 text-navy"
                      : "border-mint-200 bg-white text-navy",
                  )}
                >
                  <Bookmark
                    aria-hidden="true"
                    size={16}
                    className="text-mint-600"
                  />
                  {f.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/offres/filtres"
                className="inline-flex min-h-11 items-center gap-1.5 px-2 text-[15px] font-semibold text-blue"
              >
                <Settings2 aria-hidden="true" size={16} />
                Gérer
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
      {canSave ? (
        <SaveFilterForm
          current={current}
          suggestion={filterLabel(current)}
          full={max !== null && saved.length >= max}
          max={max}
        />
      ) : null}
    </div>
  );
}
