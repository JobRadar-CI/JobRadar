import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { RadarMark } from "@/components/ui/Logo";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = {
  // Neutral titles: a 404 shown to non-admins must not reveal the back-office.
  title: { default: "JobRadar", template: "%s · JobRadar" },
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
  { href: "/admin/offres", label: "Offres" },
  { href: "/admin/entreprises", label: "Entreprises" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/journal", label: "Journal" },
];

/** Back-office (CLAUDE.md §17, lot 10). Every page checks the admin role on the server. */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();
  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link
            href="/admin"
            className="flex items-center gap-2 font-display text-lg font-bold"
          >
            <RadarMark size={32} /> Back-office
          </Link>
          <nav aria-label="Back-office" className="flex flex-wrap gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/accueil" className="ml-auto text-sm text-mint underline">
            Retour à l’application
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
