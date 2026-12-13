import Link from "next/link";
import { Wordmark } from "@/components/ui/Logo";

export function PublicHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-2 sm:px-4">
        <Link
          href="/"
          aria-label="JobRadar, accueil"
          className="shrink-0 rounded-full"
        >
          <Wordmark size={30} textClassName="text-[20px] sm:text-[22px]" />
        </Link>
        <nav aria-label="Compte" className="flex items-center gap-0.5">
          <Link
            href="/connexion"
            className="inline-flex min-h-11 items-center rounded-full px-2.5 text-[13px] font-extrabold text-blue uppercase hover:bg-blue-50 sm:px-3 sm:text-sm sm:tracking-wide"
          >
            Connexion
          </Link>
          <Link
            href="/inscription"
            className="inline-flex min-h-11 items-center rounded-full bg-navy px-3.5 text-[13px] font-extrabold text-white uppercase transition-transform duration-150 ease-soft active:scale-[0.97] sm:px-4 sm:text-sm sm:tracking-wide"
          >
            S’inscrire
          </Link>
        </nav>
      </div>
    </header>
  );
}
