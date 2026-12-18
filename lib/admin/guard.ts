import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { userSession } from "@/lib/applications/queries";
import {
  canOpen,
  isStaffRole,
  type AdminSection,
  type StaffRole,
} from "./roles";

/**
 * The signed-in back-office member, without the two-step check. Used by the
 * verification page only. Anyone else gets a plain 404: the back-office does not
 * reveal that it exists.
 */
export const staffSession = cache(async () => {
  const s = await userSession();
  if (!s) notFound();
  const { data } = await s.db
    .from("profiles")
    .select("role, suspended_at")
    .eq("user_id", s.userId)
    .maybeSingle();
  if (!isStaffRole(data?.role) || data?.suspended_at) notFound();
  const { data: claims } = await s.db.auth.getClaims();
  return {
    ...s,
    role: data.role as StaffRole,
    aal2: claims?.claims?.aal === "aal2",
  };
});

/**
 * Back-office guard (CLAUDE.md §8, M10): role read in the database on every request,
 * two-step verification (TOTP) required, and the section allowed for the role.
 */
export async function requireStaff(section: AdminSection) {
  const s = await staffSession();
  if (!s.aal2) redirect("/admin-verification");
  if (!canOpen(s.role, section)) notFound();
  return s;
}

/** Admin-only sections and actions. */
export async function requireAdmin() {
  return requireStaff("team");
}
