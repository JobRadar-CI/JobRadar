import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/features/admin/AdminShell";
import { requireStaff } from "@/lib/admin/guard";
import { ADMIN_NAV, ROLE_LABELS, canOpen } from "@/lib/admin/roles";

export const metadata: Metadata = {
  // Neutral titles: a 404 shown to others must not reveal the back-office.
  title: { default: "JobRadar", template: "%s · JobRadar" },
  robots: { index: false, follow: false },
  manifest: "/admin/app.webmanifest",
  appleWebApp: { title: "JR Admin" },
};

export const viewport: Viewport = {
  themeColor: "#050d1a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
  const nav = ADMIN_NAV.filter((item) => canOpen(s.role, item.section)).map(
    ({ href, label }) => ({ href, label }),
  );
  return (
    <AdminShell nav={nav} role={ROLE_LABELS[s.role]}>
      {children}
    </AdminShell>
  );
}
