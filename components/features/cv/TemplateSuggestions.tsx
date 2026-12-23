"use client";

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import type { CvProfile } from "@/lib/cv/schema";
import type { Suggestion } from "@/lib/cv/templates/recommend";
import { getTemplate } from "@/lib/cv/templates/manifest";
import { layoutInput } from "@/lib/cv/templates/input";
import { cn } from "@/lib/ui/cn";
import { CvSheet, sheetWidthPx } from "./CvSheet";
import { FitSheet } from "./FitSheet";

/** The templates advised for this CV, drawn with the user's own content. */
export function TemplateSuggestions({
  profile,
  suggestions,
  current,
}: {
  profile: CvProfile;
  suggestions: Suggestion[];
  current: string;
}) {
  if (!suggestions.length) return null;
  return (
    <section
      aria-labelledby="modeles-conseilles"
      className="flex flex-col gap-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="modeles-conseilles"
          className="font-display font-bold text-navy"
        >
          Modèles conseillés pour toi
        </h2>
        <Link
          href="/cv/editer?onglet=modele"
          className="inline-flex min-h-11 items-center font-semibold text-blue underline"
        >
          Voir les 20 modèles
        </Link>
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {suggestions.map((item) => {
          const def = getTemplate(item.slug);
          const selected = item.slug === current;
          const input = layoutInput(profile, { template: item.slug });
          return (
            <li key={item.slug}>
              <Link
                href={
                  item.locked
                    ? "/profil/abonnement?depuis=cv"
                    : `/onboarding/cv-refait?modele=${item.slug}`
                }
                replace={!item.locked}
                scroll={false}
                aria-current={selected ? "true" : undefined}
                aria-label={`${def.name}${item.locked ? ", réservé au Pass" : ""}. ${item.reason}`}
                className={cn(
                  "flex h-full flex-col gap-1 rounded-card border-2 bg-white p-1.5 transition-transform active:scale-[0.97]",
                  selected ? "border-mint-600" : "border-line",
                )}
              >
                <span
                  aria-hidden="true"
                  className="relative block aspect-[210/297] overflow-hidden rounded-[10px] border border-line"
                >
                  <FitSheet pageWidthPx={sheetWidthPx(input)} initialZoom={0.2}>
                    <CvSheet input={input} label="" />
                  </FitSheet>
                  {item.locked ? (
                    <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-navy text-white">
                      <Lock size={12} />
                    </span>
                  ) : null}
                  {selected ? (
                    <span className="absolute top-1 left-1 grid size-6 place-items-center rounded-full bg-mint-600 text-white">
                      <Check size={14} />
                    </span>
                  ) : null}
                </span>
                <span className="text-center font-semibold text-navy">
                  {def.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-muted">
        {
          (suggestions.find((s) => s.slug === current) ?? suggestions[0]!)
            .reason
        }
        .
      </p>
    </section>
  );
}
