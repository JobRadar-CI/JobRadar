import Link from "next/link";
import { Wordmark } from "@/components/ui/Logo";
import { NAV_LINKS } from "@/lib/landing/content";
import { ThemeButton } from "@/components/features/theme/ThemeSwitch";
import { AccountLinks } from "./StartLink";
import { StickyShadow } from "./StickyShadow";

/** Sticky public header: logo, anchors on large screens, account actions. */
export function PublicHeader() {
  return (
    <header
      id="site-header"
      className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur transition-shadow duration-200 data-[scrolled=true]:shadow-[0_2px_12px_rgba(8,29,53,0.08)]"
    >
      <StickyShadow targetId="site-header" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-2 sm:px-4">
        <Link
          href="/"
          aria-label="JobRadar, accueil"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full"
        >
          <Wordmark size={30} textClassName="text-[19px] sm:text-[22px]" />
        </Link>
        <nav
          aria-label="Sections de la page"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-base font-semibold text-navy hover:bg-navy/5"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Compte" className="flex items-center gap-0.5">
          <span className="hidden sm:block">
            <ThemeButton />
          </span>
          <AccountLinks />
        </nav>
      </div>
    </header>
  );
}
