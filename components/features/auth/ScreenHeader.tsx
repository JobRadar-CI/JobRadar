import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

/** Screen title bar with a back button (maquettes 2 to 6 and 9), optional actions on the right. */
export function ScreenHeader({
  title,
  backHref,
  actions,
}: {
  title: string;
  backHref: string;
  actions?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 grid grid-cols-[96px_1fr_96px] items-center border-b border-line bg-white px-2 py-1">
      <Link
        href={backHref}
        aria-label="Retour"
        className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
      >
        <ArrowLeft aria-hidden="true" size={22} />
      </Link>
      {title ? (
        <h1 className="text-center font-display text-lg font-bold text-navy">
          {title}
        </h1>
      ) : (
        <span aria-hidden="true" />
      )}
      <div className="flex items-center justify-end">{actions}</div>
    </header>
  );
}
