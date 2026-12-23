"use server";

import { createClient } from "@/lib/supabase/server";
import { newPasswordSchema } from "./password-rules";

export type PasswordState = {
  status: "idle" | "saved" | "error";
  message?: string;
};

/** Chooses or changes the password of the signed-in person. */
export async function setPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const password = newPasswordSchema.safeParse(formData.get("password"));
  if (!password.success)
    return { status: "error", message: password.error.issues[0]?.message };
  if (password.data !== formData.get("confirm"))
    return {
      status: "error",
      message: "Les deux mots de passe sont différents.",
    };
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getClaims()) ?? { data: null };
  if (!supabase || !data?.claims?.sub)
    return { status: "error", message: "Reconnecte-toi puis réessaie." };
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error)
    return {
      status: "error",
      message:
        "Le mot de passe n’a pas pu être enregistré. Reconnecte-toi par le lien, puis réessaie.",
    };
  return { status: "saved", message: "Mot de passe enregistré." };
}
