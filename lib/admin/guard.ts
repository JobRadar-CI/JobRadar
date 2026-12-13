import { notFound } from "next/navigation";
import { userSession } from "@/lib/applications/queries";

/**
 * Admin back-office guard (CLAUDE.md §8): the role is read in the database with the
 * user's own session, on every request. Anyone else gets a plain 404, so the
 * back-office does not even reveal that it exists.
 */
export async function requireAdmin() {
  const s = await userSession();
  if (!s) notFound();
  const { data } = await s.db
    .from("profiles")
    .select("role")
    .eq("user_id", s.userId)
    .maybeSingle();
  if (data?.role !== "admin") notFound();
  return s;
}
