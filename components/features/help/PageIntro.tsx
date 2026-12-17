import type { ReactNode } from "react";

/** Title block of the public information pages. */
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2">
      {eyebrow ? (
        <p className="text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="font-display text-[28px] leading-tight font-extrabold text-balance text-navy sm:text-4xl">
        {title}
      </h1>
      {children ? (
        <div className="text-base text-navy/80 sm:text-lg">{children}</div>
      ) : null}
    </header>
  );
}
