import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Screen title bar with a back button (maquettes 2 to 6). */
export function ScreenHeader({
  title,
  backHref,
}: {
  title: string;
  backHref: string;
}) {
  return (
    <header className="sticky top-0 z-20 grid grid-cols-[44px_1fr_44px] items-center border-b border-line bg-white px-2 py-1">
      <Link
        href={backHref}
        aria-label="Retour"
        className="grid size-11 place-items-center rounded-full text-navy hover:bg-bg"
      >
        <ArrowLeft aria-hidden="true" size={22} />
      </Link>
      <h1 className="text-center font-display text-lg font-bold text-navy">
        {title}
      </h1>
      <span aria-hidden="true" />
    </header>
  );
}
