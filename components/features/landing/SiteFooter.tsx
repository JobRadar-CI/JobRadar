import { ThemeChoice } from "@/components/features/theme/ThemeSwitch";
import Link from "next/link";
import { Wordmark } from "@/components/ui/Logo";
import { FOOTER, SLOGAN } from "@/lib/landing/content";

/** Public footer (LANDING_PAGE §4.14). */
export function SiteFooter() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link
            href="/"
            aria-label="JobRadar, accueil"
            className="inline-flex min-h-11 items-center rounded-full"
          >
            <Wordmark size={30} onDark textClassName="text-[20px]" />
          </Link>
          <p className="mt-3 text-sm font-bold tracking-[0.2em] text-mint uppercase">
            {SLOGAN}
          </p>
          <p className="mt-2 text-base text-white/80">{FOOTER.place}</p>
        </div>
        {FOOTER.columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-display text-base font-bold">{col.title}</h2>
            <ul className="mt-2 flex flex-col">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-11 min-w-11 items-center text-base text-white/80 underline-offset-4 hover:text-white hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-xs px-4 pb-4">
        <ThemeChoice />
      </div>
      <p className="border-t border-white/10 py-4 text-center text-sm text-white/70">
        © {new Date().getFullYear()} JobRadar
      </p>
    </footer>
  );
}
