import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { RadarMark } from "@/components/ui/Logo";
import { requireStaff } from "@/lib/admin/guard";
import { ADMIN_NAV, ROLE_LABELS, canOpen } from "@/lib/admin/roles";

export const metadata: Metadata = {
  // Neutral titles: a 404 shown to others must not reveal the back-office.
  title: { default: "JobRadar", template: "%s · JobRadar" },
  robots: { index: false, follow: false },
};

/**
 * Back-office (M10). Every page checks the role and the two-step verification on the
 * server; the menu only shows the sections the role opens.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const s = await requireStaff("dashboard");
  const nav = ADMIN_NAV.filter((item) => canOpen(s.role, item.section));
  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link
            href="/admin"
            className="flex items-center gap-2 font-display text-lg font-bold"
          >
            <RadarMark size={32} /> Back-office
          </Link>
          <nav aria-label="Back-office" className="flex flex-wrap gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto inline-flex min-h-8 items-center rounded-full bg-white/10 px-3 text-sm">
            {ROLE_LABELS[s.role]}
          </span>
          <Link href="/accueil" className="text-sm text-mint underline">
            Retour à l’application
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
