"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Home, Search, User } from "lucide-react";
import { Wordmark } from "./Logo";
import { cn } from "@/lib/ui/cn";

export const TABS = [
  { href: "/accueil", label: "Accueil", icon: Home },
  { href: "/offres", label: "Offres", icon: Search },
  { href: "/candidatures", label: "Candidatures", icon: Briefcase },
  { href: "/profil", label: "Profil", icon: User },
] as const;

/** Bottom tab bar on phones, side rail from 1024 px. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur",
        "lg:inset-y-0 lg:right-auto lg:w-60 lg:border-t-0 lg:border-r lg:pb-0",
      )}
    >
      <div className="hidden px-5 pt-6 pb-8 lg:block">
        <Wordmark size={32} />
      </div>
      <ul className="grid grid-cols-4 lg:flex lg:flex-col lg:gap-1 lg:px-3">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 text-[14px] font-semibold transition-colors duration-150",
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
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
