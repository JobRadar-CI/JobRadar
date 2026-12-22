"use server";

import { callerIp, withinWindow } from "@/lib/security/ip-limit";
import { createClient } from "@/lib/supabase/server";
import { contactSchema } from "./schema";

export type ContactState = {
  status: "idle" | "sent" | "error";
  message?: string;
  field?: string;
};

/**
 * Stores a /contact message (M11). Anyone may send one; only admins read them. A
 * hidden "website" field catches robots. Logs carry no content and no contact detail.
 */
export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  if (String(formData.get("website") ?? "").trim()) return { status: "sent" };
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    contact: formData.get("contact"),
    topic: formData.get("topic"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      status: "error",
      message: issue?.message ?? "Vérifie le formulaire.",
      field: issue?.path[0]?.toString(),
    };
  }
  const db = await createClient();
  if (!db)
    return {
      status: "error",
      message: "Le formulaire n’est pas encore ouvert. Réessaie plus tard.",
    };
  if (!withinWindow(`contact:${await callerIp()}`, 5, 600))
    return {
      status: "error",
      message: "Trop de messages. Réessaie dans quelques minutes.",
    };
  const {
    data: { user },
  } = await db.auth.getUser();
  const { error } = await db
    .from("contact_messages")
    .insert({ ...parsed.data, user_id: user?.id ?? null });
  if (error) {
    console.warn(`[contact] not stored (code ${error.code ?? "none"})`);
    return {
      status: "error",
      message:
        error.code === "54000"
          ? "Beaucoup de messages en ce moment. Réessaie dans quelques minutes."
          : "Ton message n’a pas pu être envoyé. Réessaie dans un instant.",
    };
  }
  return { status: "sent" };
}
