"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { profileFromForm } from "./edit";
import { scoreAfter } from "./rewrite";
import { cvProfileSchema } from "./schema";
import { toJson } from "./store";

const PAGE = "/onboarding/cv-refait";

/** Where to go after saving: back to "Mon CV" when the edit started there. */
const doneUrl = (form: FormData) =>
  form.get("depuis") === "cv" ? "/profil/cv?ok=modifie" : PAGE;

/** Saves the user's own edits to their improved CV; Radar no longer rewrites it. */
export async function saveEditedCv(form: FormData) {
  const cvId = z.uuid().safeParse(form.get("cvId"));
  if (!cvId.success) redirect(`${PAGE}/modifier?erreur=1`);
  const supabase = await createClient();
  if (!supabase) redirect("/connexion");

  // RLS: only the user's own document can be read and updated.
  const { data } = await supabase
    .from("cv_documents")
    .select("structured")
    .eq("id", cvId.data)
    .eq("kind", "improved")
    .maybeSingle();
  const base = cvProfileSchema.safeParse(data?.structured);
  if (!base.success) redirect(`${PAGE}?erreur=cv`);

  const profile = profileFromForm(base.data, form);
  if (!profile) redirect(`${PAGE}/modifier?erreur=1`);

  const { error } = await supabase
    .from("cv_documents")
    .update({
      structured: toJson(profile),
      score: scoreAfter(profile),
      user_edited: true,
      pdf_path: null,
    })
    .eq("id", cvId.data);
  if (error) redirect(`${PAGE}/modifier?erreur=1`);
  redirect(doneUrl(form));
}

/** Drops the user's edits: Radar rebuilds the CV from the original and the answers. */
export async function resetEditedCv(form: FormData) {
  const cvId = z.uuid().safeParse(form.get("cvId"));
  if (!cvId.success) redirect(PAGE);
  const supabase = await createClient();
  if (!supabase) redirect("/connexion");
  await supabase
    .from("cv_documents")
    .update({ user_edited: false, pdf_path: null })
    .eq("id", cvId.data)
    .eq("kind", "improved");
  redirect(doneUrl(form));
}
