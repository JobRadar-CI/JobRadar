import type { ReactNode } from "react";
import { DemoBanner } from "@/components/features/demo/DemoBanner";
import { OfflineSync } from "@/components/features/pwa/OfflineSync";
import { InstallInvite } from "@/components/features/pwa/InstallInvite";
import { Fab } from "@/components/ui/Fab";
import { TabBar } from "@/components/ui/TabBar";

/** Signed-in area: bottom tab bar on phones, side rail on large screens. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-60">
      <OfflineSync />
      <DemoBanner />
      <main className="mx-auto w-full max-w-5xl animate-page-in pb-40 lg:pb-12">
        {children}
      </main>
      <Fab />
      <InstallInvite />
      <TabBar />
    </div>
  );
}
