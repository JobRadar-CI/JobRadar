"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { callerIp, withinWindow } from "@/lib/security/ip-limit";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, safeNextPath } from "@/lib/validation/auth";
import { authErrorMessage } from "./errors";

export type PasswordSignInState = { error?: string };

const passwordSignInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Saisis ton mot de passe.").max(200),
});

/**
 * Password sign-in, only for accounts the team created with a password (test account,
 * future team accounts). Everyone else signs in with the e-mail link.
 */
export async function signInWithPasswordAction(
  _prev: PasswordSignInState,
  formData: FormData,
): Promise<PasswordSignInState> {
  const parsed = passwordSignInSchema.safeParse({
    email: String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Vérifie tes accès." };
  }
  const supabase = await createClient();
  if (!supabase)
    return {
      error: "La connexion n’est pas encore ouverte. Reviens très bientôt.",
    };
  if (!withinWindow(`password:${await callerIp()}`, 10, 600))
    return { error: "Trop d’essais. Réessaie dans quelques minutes." };
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "invalid_credentials")
      return { error: "E-mail ou mot de passe incorrect." };
    return { error: authErrorMessage(error) };
  }
  redirect(safeNextPath(formData.get("next"), "/accueil"));
}
