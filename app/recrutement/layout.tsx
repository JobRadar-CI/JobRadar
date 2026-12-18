import type { Metadata } from "next";
import { SiteAnnouncement } from "@/components/features/announcements/SiteAnnouncement";
import type { ReactNode } from "react";
import { OfflineNotice } from "@/components/features/recruiters/OfflineNotice";
import { RecruiterNav } from "@/components/features/recruiters/RecruiterNav";
import { requireRecruiter } from "@/lib/recruiters/queries";

export const metadata: Metadata = {
  title: { default: "Espace recruteur", template: "%s · JobRadar" },
  robots: { index: false, follow: false },
};

/** M4 · Recruiter space: its own layout, no candidate tab bar. Anyone else gets a 404. */
export default async function RecruiterLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRecruiter();
  return (
    <div className="min-h-dvh bg-bg lg:pl-60">
      <SiteAnnouncement />
      <OfflineNotice />
      <main className="mx-auto w-full max-w-5xl animate-page-in px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">
        {children}
      </main>
      <RecruiterNav />
    </div>
  );
}
