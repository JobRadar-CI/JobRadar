"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const jobId = z.uuid();

export type SaveResult =
  { ok: true; saved: boolean } | { ok: false; message: string };

/** Adds or removes an offer from the user's favourites (RLS: own rows only). */
export async function setJobSaved(
  id: string,
  saved: boolean,
): Promise<SaveResult> {
  const parsed = jobId.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Offre introuvable." };
  const supabase = await createClient();
  if (!supabase)
    return { ok: false, message: "Le service n’est pas encore ouvert." };
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return { ok: false, message: "Ta session a expiré. Reconnecte-toi." };

  const { error } = saved
    ? await supabase
        .from("saved_jobs")
        .upsert(
          { user_id: userId, job_id: parsed.data },
          { onConflict: "user_id,job_id", ignoreDuplicates: true },
        )
    : await supabase.from("saved_jobs").delete().eq("job_id", parsed.data);
  if (error) return { ok: false, message: "Ça n’a pas marché. Réessaie." };
  revalidatePath("/offres");
  return { ok: true, saved };
}

/** Reasons offered by "Pas pour moi" (M6); stored for later matching work. */
const dismissReason = z.enum([
  "metier",
  "ville",
  "salaire",
  "contrat",
  "deja",
  "autre",
]);
export type DismissReason = z.infer<typeof dismissReason>;

export type DismissResult = { ok: true } | { ok: false; message: string };

/**
 * "Pas pour moi": hides an offer from the dashboard and the list. An offer that was
 * never scored for the user gets a match row first, so it can carry the choice.
 */
export async function dismissMatch(
  id: string,
  reason: string,
): Promise<DismissResult> {
  const parsed = jobId.safeParse(id);
  const why = dismissReason.safeParse(reason);
  if (!parsed.success || !why.success)
    return { ok: false, message: "Offre introuvable." };
  const supabase = await createClient();
  if (!supabase)
    return { ok: false, message: "Le service n’est pas encore ouvert." };
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return { ok: false, message: "Ta session a expiré. Reconnecte-toi." };
  const mark = () =>
    supabase
      .from("job_matches")
      .update({
        dismissed_at: new Date().toISOString(),
        dismiss_reason: why.data,
      })
      .eq("user_id", userId)
      .eq("job_id", parsed.data)
      .select("id");
  let { data, error } = await mark();
  if (!error && !data?.length) {
    const inserted = await supabase
      .from("job_matches")
      .insert({ user_id: userId, job_id: parsed.data, score: 0, reasons: [] });
    if (!inserted.error) ({ data, error } = await mark());
    else error = inserted.error;
  }
  if (error || !data?.length) {
    console.warn(`[matching] dismiss failed code=${error?.code ?? "none"}`);
    return { ok: false, message: "Ça n’a pas marché. Réessaie." };
  }
  revalidatePath("/accueil");
  revalidatePath("/offres");
  return { ok: true };
}

/** "Annuler" right after "Pas pour moi". */
export async function restoreMatch(id: string): Promise<DismissResult> {
  const parsed = jobId.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Offre introuvable." };
  const supabase = await createClient();
  if (!supabase)
    return { ok: false, message: "Le service n’est pas encore ouvert." };
  const { error } = await supabase
    .from("job_matches")
    .update({ dismissed_at: null, dismiss_reason: null })
    .eq("job_id", parsed.data);
  if (error) return { ok: false, message: "Ça n’a pas marché. Réessaie." };
  revalidatePath("/accueil");
  revalidatePath("/offres");
  return { ok: true };
}
