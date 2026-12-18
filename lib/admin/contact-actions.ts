"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "./guard";

const input = z.object({
  id: z.uuid(),
  status: z.enum(["new", "read", "closed"]),
});

/** Changes the status of a /contact message; journalised without its content. */
export async function setContactStatusAction(formData: FormData) {
  const parsed = input.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) redirect("/admin/messages?erreur=1");
  const s = await requireStaff("messages");
  const { error } = await s.db
    .from("contact_messages")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);
  if (!error) {
    const { error: auditError } = await s.db.rpc("log_admin_action", {
      p_action: `contact.${parsed.data.status}`,
      p_target: parsed.data.id,
      p_meta: {},
    });
    if (auditError)
      console.warn(`[admin] audit failed code=${auditError.code ?? "unknown"}`);
  }
  revalidatePath("/admin/messages");
  redirect(`/admin/messages?ok=${error ? "0" : "1"}`);
}
