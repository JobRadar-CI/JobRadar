import type { ReactNode } from "react";
import { SiteAnnouncement } from "@/components/features/announcements/SiteAnnouncement";
import { InstallBanner } from "@/components/features/pwa/InstallBanner";
import { PublicHeader } from "@/components/features/landing/PublicHeader";
import { SiteFooter } from "@/components/features/landing/SiteFooter";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteAnnouncement />
      <InstallBanner />
      <PublicHeader />
      <main className="flex-1 animate-page-in">{children}</main>
      <SiteFooter />
    </div>
  );
}
