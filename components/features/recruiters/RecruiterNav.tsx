"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Building2,
  LayoutDashboard,
  User,
  Users,
} from "lucide-react";
import { Wordmark } from "@/components/ui/Logo";
import { cn } from "@/lib/ui/cn";

export const RECRUITER_TABS = [
  {
    href: "/recrutement",
    label: "Tableau de bord",
    short: "Accueil",
    icon: LayoutDashboard,
  },
  {
    href: "/recrutement/offres",
    label: "Offres",
    short: "Offres",
    icon: Briefcase,
  },
  {
    href: "/recrutement/candidats",
    label: "Candidats",
    short: "Candidats",
    icon: Users,
  },
  {
    href: "/recrutement/entreprise",
    label: "Entreprise",
    short: "Entreprise",
    icon: Building2,
  },
  { href: "/recrutement/compte", label: "Compte", short: "Compte", icon: User },
] as const;

/** M4 · Recruiter navigation: bottom bar on phones, side rail from 1024 px. */
export function RecruiterNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation recruteur"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur",
        "lg:inset-y-0 lg:right-auto lg:w-60 lg:border-t-0 lg:border-r lg:pb-0",
      )}
    >
      <div className="hidden px-5 pt-6 pb-2 lg:block">
        <Wordmark size={32} />
        <p className="mt-2 text-xs font-bold tracking-[0.2em] text-mint-700 uppercase">
          Recruteur
        </p>
      </div>
      <ul className="grid grid-cols-5 lg:mt-6 lg:flex lg:flex-col lg:gap-1 lg:px-3">
        {RECRUITER_TABS.map(({ href, label, short, icon: Icon }) => {
          const active =
            href === "/recrutement"
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 text-[12px] font-semibold transition-colors duration-150 min-[400px]:text-[14px] lg:text-base",
                  "lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-base",
                  active
                    ? "text-navy lg:bg-navy lg:text-white"
                    : "text-muted hover:text-navy",
                )}
              >
                <Icon
                  aria-hidden="true"
                  size={22}
                  strokeWidth={active ? 2.4 : 2}
                />
                <span className="lg:hidden">{short}</span>
                <span className="hidden lg:inline">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
