"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { HelpTheme } from "@/lib/help/content";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Help questions grouped by theme, with an instant search (no network). */
export function HelpSearch({ themes }: { themes: HelpTheme[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return themes;
    return themes
      .map((t) => ({
        ...t,
        entries: t.entries.filter((e) => {
          const hay = normalize(`${e.q} ${e.a}`);
          return words.every((w) => hay.includes(w));
        }),
      }))
      .filter((t) => t.entries.length);
  }, [query, themes]);
  const count = filtered.reduce((n, t) => n + t.entries.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <div role="search" className="relative">
        <label htmlFor="help-search" className="sr-only">
          Chercher dans l’aide
        </label>
        <Search
          aria-hidden="true"
          size={20}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
        />
        <input
          id="help-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex. : lien de connexion, paiement, score"
          className="min-h-12 w-full rounded-field border border-line bg-white pr-4 pl-12 text-base text-navy placeholder:text-muted focus:border-navy focus:ring-4 focus:ring-navy/10 focus:outline-none"
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {query ? `${count} réponse${count > 1 ? "s" : ""}` : ""}
      </p>
      {!query ? (
        <nav aria-label="Thèmes" className="flex flex-wrap gap-2">
          {themes.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-base font-semibold text-navy hover:bg-bg"
            >
              {t.title}
            </a>
          ))}
        </nav>
      ) : null}
      {filtered.length === 0 ? (
        <p className="rounded-card border border-line bg-white p-5 text-base text-navy">
          Aucune réponse pour « {query} ». Essaie un autre mot, ou écris-nous
          depuis la page{" "}
          <a href="/contact" className="font-semibold text-blue underline">
            Contact
          </a>
          .
        </p>
      ) : (
        filtered.map((t) => (
          <section
            key={t.id}
            id={t.id}
            aria-labelledby={`${t.id}-title`}
            className="scroll-mt-20"
          >
            <h2
              id={`${t.id}-title`}
              className="font-display text-xl font-bold text-navy"
            >
              {t.title}
            </h2>
            <div className="mt-3 flex flex-col gap-3">
              {t.entries.map((e) => (
                <details
                  key={e.q}
                  open={Boolean(query)}
                  className="group rounded-card border border-line bg-white px-5"
                >
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                    {e.q}
                    <span
                      aria-hidden="true"
                      className="text-xl text-mint-700 transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-4 text-base text-navy/80">{e.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
