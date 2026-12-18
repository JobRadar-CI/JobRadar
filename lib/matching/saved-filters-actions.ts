"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  alertFrequencySchema,
  filterNameSchema,
  filtersHref,
  hasFilters,
  pickFilters,
  SAVED_FILTERS_LIMIT_MESSAGE,
} from "./saved-filters";

export type FilterFormState =
  { status: "idle" } | { status: "error"; message: string; limit?: boolean };

async function session() {
  const db = await createClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  return data?.claims?.sub ? db : null;
}

function problem(error: { code?: string; message?: string; hint?: string }) {
  if (error.message === "saved_filters_limit")
    return {
      message: SAVED_FILTERS_LIMIT_MESSAGE(error.hint ?? null),
      limit: true,
    };
  if (error.code === "23505")
    return {
      message: "Tu as déjà un filtre avec ce nom. Choisis-en un autre.",
    };
  return { message: "Ça n’a pas marché. Réessaie." };
}

/** Saves the current /offres filters under a name. */
export async function saveFilter(
  _prev: FilterFormState,
  form: FormData,
): Promise<FilterFormState> {
  const filters = pickFilters(Object.fromEntries(form.entries()));
  if (!hasFilters(filters))
    return {
      status: "error",
      message: "Choisis d’abord un métier, une ville ou un contrat.",
    };
  const name = filterNameSchema.safeParse(form.get("name"));
  if (!name.success)
    return { status: "error", message: name.error.issues[0]!.message };
  const db = await session();
  if (!db)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  const frequency = alertFrequencySchema.catch("off").parse(form.get("alerte"));
  const { error } = await db.from("saved_filters").insert({
    name: name.data,
    filters,
    alert_frequency: frequency,
    alert_checked_at: frequency === "off" ? null : new Date().toISOString(),
  });
  if (error) return { status: "error", ...problem(error) };
  revalidatePath("/offres");
  redirect(
    `${filtersHref(filters)}${filtersHref(filters).includes("?") ? "&" : "?"}filtre=${frequency === "off" ? "enregistre" : "alerte"}`,
  );
}

const id = z.uuid();

export async function renameFilter(
  _prev: FilterFormState,
  form: FormData,
): Promise<FilterFormState> {
  const parsedId = id.safeParse(form.get("id"));
  const name = filterNameSchema.safeParse(form.get("name"));
  if (!parsedId.success)
    return { status: "error", message: "Filtre introuvable." };
  if (!name.success)
    return { status: "error", message: name.error.issues[0]!.message };
  const db = await session();
  if (!db)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  const { error } = await db
    .from("saved_filters")
    .update({ name: name.data })
    .eq("id", parsedId.data);
  if (error) return { status: "error", ...problem(error) };
  revalidatePath("/offres");
  redirect("/offres/filtres?ok=renomme");
}

export async function deleteFilter(form: FormData) {
  const parsedId = id.safeParse(form.get("id"));
  const db = await session();
  if (parsedId.success && db)
    await db.from("saved_filters").delete().eq("id", parsedId.data);
  revalidatePath("/offres");
  redirect("/offres/filtres?ok=supprime");
}

/** /profil/alertes: how often a saved search alerts, and by which channel. */
export async function updateAlert(form: FormData) {
  const parsedId = id.safeParse(form.get("id"));
  const frequency = alertFrequencySchema.safeParse(form.get("alerte"));
  const db = await session();
  if (!parsedId.success || !frequency.success || !db)
    redirect("/profil/alertes?ok=erreur");
  const { error } = await db
    .from("saved_filters")
    .update({
      alert_frequency: frequency.data,
      alert_push: form.get("push") === "on",
      alert_email: form.get("email") === "on",
      ...(frequency.data === "off" ? { alert_checked_at: null } : {}),
    })
    .eq("id", parsedId.data);
  // A newly switched-on alert only speaks of offers published from now on.
  if (!error && frequency.data !== "off")
    await db
      .from("saved_filters")
      .update({ alert_checked_at: new Date().toISOString() })
      .eq("id", parsedId.data)
      .is("alert_checked_at", null);
  revalidatePath("/profil/alertes");
  redirect(`/profil/alertes?ok=${error ? "erreur" : "1"}`);
}
