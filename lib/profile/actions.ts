"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { userSession } from "@/lib/applications/queries";
import { sniffCvFile } from "@/lib/cv/file-type";
import { DEMO_BLOCKED } from "@/lib/demo/config";
import { isDemoSession } from "@/lib/demo/session";
import { needsRefresh } from "@/lib/matching/freshness";
import { MAX_AVATAR_BYTES } from "@/lib/profile/options";
import { refreshMatches } from "@/lib/matching/refresh";
import {
  fieldErrors,
  personalInfoSchema,
  searchPrefsInput,
  searchPrefsSchema,
} from "@/lib/validation/profile";

export type FormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  errors?: Record<string, string>;
};

async function signedIn(next: string) {
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return s;
}

/**
 * Recomputes the recommendations after a profile change, at most once a minute:
 * otherwise the next visit to the offers does it.
 */
async function refreshAfterChange(
  db: Awaited<ReturnType<typeof signedIn>>["db"],
  userId: string,
): Promise<boolean> {
  const { data } = await db
    .from("profiles")
    .select("updated_at, matches_refreshed_at, prefs_updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  const due = needsRefresh({
    hasMatches: true,
    refreshedAt: data?.matches_refreshed_at ?? null,
    cvUpdatedAt: null,
    prefsUpdatedAt: data?.prefs_updated_at ?? null,
  });
  if (!due) return false;
  const result = await refreshMatches(db, userId);
  if (result.status === "error")
    console.warn(`[profile] match refresh failed: ${result.error}`);
  return result.status === "ok";
}

export async function saveSearchPrefsAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { db, userId } = await signedIn("/profil/recherche");
  if (await isDemoSession()) return { status: "error", message: DEMO_BLOCKED };
  const parsed = searchPrefsSchema.safeParse(searchPrefsInput(form));
  if (!parsed.success)
    return {
      status: "error",
      message: "Vérifie les champs en rouge.",
      errors: fieldErrors(parsed.error),
    };
  const p = parsed.data;
  const { error } = await db
    .from("profiles")
    .update({
      target_roles: p.targetRoles,
      target_role: p.targetRoles[0] ?? null,
      contract_types: p.contracts,
      city: p.city,
      mobility: p.mobility,
      remote_ok: p.remoteOk,
      salary_expectation_fcfa: p.salaryMin,
      salary_max_fcfa: p.salaryMax,
      availability: p.availability,
      available_from: p.availability === "date" ? p.availableFrom : null,
      education_level: p.education,
      years_experience: p.yearsExperience,
      prefs_updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  if (error) {
    console.warn(`[profile] search prefs not saved: ${error.code}`);
    return { status: "error", message: "Enregistrement impossible. Réessaie." };
  }
  const refreshed = await refreshAfterChange(db, userId);
  revalidatePath("/profil", "layout");
  revalidatePath("/accueil");
  return {
    status: "saved",
    message: refreshed
      ? "Recherche enregistrée : tes offres sont mises à jour."
      : "Recherche enregistrée. Tes offres seront mises à jour dans une minute.",
  };
}

export async function savePersonalInfoAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { db, userId } = await signedIn("/profil/informations");
  if (await isDemoSession()) return { status: "error", message: DEMO_BLOCKED };
  const parsed = personalInfoSchema.safeParse({
    fullName: String(form.get("fullName") ?? ""),
    phone: String(form.get("phone") ?? ""),
    city: String(form.get("city") ?? ""),
  });
  if (!parsed.success)
    return {
      status: "error",
      message: "Vérifie les champs en rouge.",
      errors: fieldErrors(parsed.error),
    };
  const { data: before } = await db
    .from("profiles")
    .select("city")
    .eq("user_id", userId)
    .maybeSingle();
  const cityChanged = (before?.city ?? null) !== parsed.data.city;
  const { error } = await db
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      city: parsed.data.city,
      ...(cityChanged ? { prefs_updated_at: new Date().toISOString() } : {}),
    })
    .eq("user_id", userId);
  if (error) {
    console.warn(`[profile] info not saved: ${error.code}`);
    return { status: "error", message: "Enregistrement impossible. Réessaie." };
  }
  if (cityChanged) await refreshAfterChange(db, userId);
  revalidatePath("/profil", "layout");
  revalidatePath("/accueil");
  return { status: "saved", message: "Informations enregistrées" };
}

export async function saveAvatarAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const { db, userId } = await signedIn("/profil/informations");
  if (await isDemoSession()) return { status: "error", message: DEMO_BLOCKED };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0)
    return { status: "error", message: "Choisis une photo." };
  if (file.size > MAX_AVATAR_BYTES)
    return { status: "error", message: "Photo trop lourde. Essaie une autre." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffCvFile(bytes);
  if (kind !== "jpeg" && kind !== "png")
    return { status: "error", message: "Envoie une photo JPG ou PNG." };

  const path = `${userId}/avatar-${Date.now()}.${kind === "png" ? "png" : "jpg"}`;
  const { error: upload } = await db.storage
    .from("cv")
    .upload(path, bytes, { contentType: `image/${kind}`, upsert: false });
  if (upload) {
    console.warn(`[profile] avatar upload failed: ${upload.message}`);
    return { status: "error", message: "Envoi impossible. Réessaie." };
  }
  const { data: before } = await db
    .from("profiles")
    .select("avatar_path")
    .eq("user_id", userId)
    .maybeSingle();
  await db.from("profiles").update({ avatar_path: path }).eq("user_id", userId);
  if (before?.avatar_path)
    await db.storage.from("cv").remove([before.avatar_path]);
  revalidatePath("/profil", "layout");
  return { status: "saved", message: "Photo enregistrée" };
}

export async function removeAvatarAction(): Promise<FormState> {
  const { db, userId } = await signedIn("/profil/informations");
  if (await isDemoSession()) return { status: "error", message: DEMO_BLOCKED };
  const { data: before } = await db
    .from("profiles")
    .select("avatar_path")
    .eq("user_id", userId)
    .maybeSingle();
  await db.from("profiles").update({ avatar_path: null }).eq("user_id", userId);
  if (before?.avatar_path)
    await db.storage.from("cv").remove([before.avatar_path]);
  revalidatePath("/profil", "layout");
  return { status: "saved", message: "Photo retirée" };
}

/** Consent to the AI analysis of the CV: withdrawing it stops every new analysis. */
export async function setAiConsentAction(form: FormData): Promise<void> {
  const { db, userId } = await signedIn("/profil/confidentialite");
  if (await isDemoSession()) redirect("/profil/confidentialite?erreur=demo");
  const give = form.get("consent") === "on";
  await db
    .from("profiles")
    .update({ consent_ai_at: give ? new Date().toISOString() : null })
    .eq("user_id", userId);
  redirect(`/profil/confidentialite?ok=${give ? "ia-on" : "ia-off"}`);
}

/** Visible to recruiters (used by the recruiter space, M5). */
export async function setVisibilityAction(form: FormData): Promise<void> {
  const { db, userId } = await signedIn("/profil/confidentialite");
  if (await isDemoSession()) redirect("/profil/confidentialite?erreur=demo");
  const visible = form.get("visible") === "on";
  await db
    .from("profiles")
    .update({ consent_visibility: visible })
    .eq("user_id", userId);
  redirect(`/profil/confidentialite?ok=${visible ? "visible" : "masque"}`);
}
