import type { ReactNode } from "react";

/** Shared layout of the legal pages: readable column, 16 px text, clear headings. */
export function LegalPage({
  eyebrow,
  title,
  updatedAt,
  children,
}: {
  eyebrow: string;
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8 text-navy [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1">
      <p className="text-xs font-bold tracking-[0.14em] text-mint-700 uppercase">
        {eyebrow}
      </p>
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      <p className="text-sm text-muted">Mis à jour le {updatedAt}.</p>
      {children}
    </article>
  );
}
