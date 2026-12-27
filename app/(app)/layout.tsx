import type { ReactNode } from "react";
import { SiteAnnouncement } from "@/components/features/announcements/SiteAnnouncement";
import { redirect } from "next/navigation";
import { OfflineSync } from "@/components/features/pwa/OfflineSync";
import { InstallInvite } from "@/components/features/pwa/InstallInvite";
import { Fab } from "@/components/ui/Fab";
import { RadarPanel } from "@/components/features/radar/RadarPanel";
import { TabBar } from "@/components/ui/TabBar";
import { getAccount } from "@/lib/recruiters/queries";

/** Signed-in area: bottom tab bar on phones, side rail on large screens. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  // One account = one role (M4): recruiters have their own space.
  const account = await getAccount();
  if (account?.suspended) redirect("/compte-suspendu");
  if (account?.role === "recruiter") redirect("/recrutement");
  return (
    <div className="min-h-dvh lg:pl-60">
      <SiteAnnouncement />
      <OfflineSync />
      <main className="mx-auto w-full max-w-5xl animate-page-in pb-40 has-[[data-chat]]:animate-none has-[[data-wide]]:max-w-[1440px] lg:pb-12">
        {children}
      </main>
      <Fab />
      <RadarPanel />
      <InstallInvite />
      <TabBar />
    </div>
  );
}
