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

/** "Pas pour moi": hides a recommendation from the dashboard. */
export async function dismissMatch(id: string): Promise<SaveResult> {
  const parsed = jobId.safeParse(id);
  if (!parsed.success) return { ok: false, message: "Offre introuvable." };
  const supabase = await createClient();
  if (!supabase)
    return { ok: false, message: "Le service n’est pas encore ouvert." };
  await supabase
    .from("job_matches")
    .update({ dismissed_at: new Date().toISOString() })
    .eq("job_id", parsed.data);
  revalidatePath("/accueil");
  return { ok: true, saved: false };
}
