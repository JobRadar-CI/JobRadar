"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demoAccount, demoRecruiterAccount } from "./config";

/**
 * "Visiter en démo": signs the visitor into the shared demo account with the visitor's
 * own session cookies. Uses the public key only (no service role): the password stays
 * on the server.
 */
export async function startDemoAction() {
  const account = demoAccount();
  const supabase = await createClient();
  if (!account || !supabase) redirect("/connexion?erreur=demo");
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword(account);
  if (error) {
    console.warn(`[demo] sign-in failed code=${error.code ?? "unknown"}`);
    redirect("/connexion?erreur=demo");
  }
  redirect("/accueil");
}

/** "Visiter l’espace recruteur en démo": same principle, recruiter demo account. */
export async function startRecruiterDemoAction() {
  const account = demoRecruiterAccount();
  const supabase = await createClient();
  if (!account || !supabase) redirect("/recruteurs?erreur=demo");
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword(account);
  if (error) {
    console.warn(
      `[demo] recruiter sign-in failed code=${error.code ?? "unknown"}`,
    );
    redirect("/recruteurs?erreur=demo");
  }
  redirect("/recrutement");
}
