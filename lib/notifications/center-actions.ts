"use server";

import { revalidatePath } from "next/cache";
import { userSession } from "@/lib/applications/queries";

/** "Tout marquer comme lu" in the notification centre (M6). */
export async function markAllReadAction(): Promise<void> {
  const s = await userSession();
  if (!s) return;
  const { error } = await s.db
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", s.userId)
    .is("read_at", null);
  if (error)
    console.warn(
      `[notifications] mark all failed code=${error.code ?? "unknown"}`,
    );
  revalidatePath("/", "layout");
}
