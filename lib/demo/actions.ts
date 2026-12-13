"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { demoAccount } from "./config";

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
