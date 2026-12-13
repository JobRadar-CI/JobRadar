import type { ReactNode } from "react";
import { InstallBanner } from "@/components/features/pwa/InstallBanner";
import { PublicHeader } from "@/components/features/landing/PublicHeader";
import Link from "next/link";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <InstallBanner />
      <PublicHeader />
      <main className="flex-1 animate-page-in">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted">
          <span>JobRadar · Côte d’Ivoire</span>
          <Link
            href="/demo"
            prefetch={false}
            className="underline underline-offset-4 hover:text-navy"
          >
            Voir la démo actuelle
          </Link>
        </div>
      </footer>
    </div>
  );
}
