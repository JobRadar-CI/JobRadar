"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "./guard";
import { LIMIT_FIELDS, parseFeatures } from "./plan-form";

function done(path: string, ok: boolean, code?: string): never {
  revalidatePath(path);
  redirect(`${path}?ok=${ok ? "1" : "0"}${code ? `&code=${code}` : ""}`);
}

const planSchema = z.object({
  code: z.string().regex(/^[a-z_]{2,20}$/),
  name: z.string().trim().min(2).max(40),
  amountFcfa: z.coerce.number().int().min(0).max(1_000_000),
  durationDays: z
    .string()
    .trim()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().min(1).max(366).nullable()),
  tagline: z.string().trim().max(120),
  features: z.string().max(2000),
  position: z.coerce.number().int().min(0).max(100),
});

/** Saves a plan (price, duration, quotas, texts); the database checks and journalises. */
export async function updatePlanAction(formData: FormData) {
  const parsed = planSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    amountFcfa: formData.get("amountFcfa"),
    durationDays: String(formData.get("durationDays") ?? ""),
    tagline: String(formData.get("tagline") ?? ""),
    features: String(formData.get("features") ?? ""),
    position: formData.get("position"),
  });
  if (!parsed.success) done("/admin/formules", false, "saisie");
  const limits: Record<string, number> = {};
  for (const { key } of LIMIT_FIELDS) {
    const raw = String(formData.get(`limit_${key}`) ?? "").trim();
    if (!raw) continue; // empty = unlimited
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 100_000)
      done("/admin/formules", false, "saisie");
    limits[key] = value;
  }
  const p = parsed.data;
  const s = await requireAdmin();
  const { error } = await s.db.rpc("admin_update_plan", {
    p_code: p.code,
    p_name: p.name,
    p_amount_fcfa: p.amountFcfa,
    p_duration_days: p.durationDays as number,
    p_tagline: p.tagline,
    p_limits: limits,
    p_features: parseFeatures(p.features),
    p_active: formData.get("active") === "on",
    p_highlight: formData.get("highlight") === "on",
    p_position: p.position,
  });
  if (error)
    console.warn(`[admin] plan failed code=${error.code ?? "unknown"}`);
  revalidatePath("/");
  revalidatePath("/profil/abonnement");
  done(
    "/admin/formules",
    !error,
    error?.code === "22023" ? "formule" : undefined,
  );
}

const templateSchema = z.object({
  id: z.uuid(),
  tier: z.enum(["free", "pass"]),
  sort: z.coerce.number().int().min(0).max(999),
});

/** Activates or hides a CV template, makes it free or pass-only, sets its order. */
export async function updateTemplateAction(formData: FormData) {
  const parsed = templateSchema.safeParse({
    id: formData.get("id"),
    tier: formData.get("tier"),
    sort: formData.get("sort"),
  });
  if (!parsed.success) done("/admin/modeles-cv", false, "saisie");
  const t = parsed.data;
  const active = formData.get("active") === "on";
  const s = await requireAdmin();
  const { error } = await s.db
    .from("cv_templates")
    .update({ tier: t.tier, sort: t.sort, active })
    .eq("id", t.id);
  if (!error) {
    const { error: auditError } = await s.db.rpc("log_admin_action", {
      p_action: "template.updated",
      p_target: t.id,
      p_meta: { tier: t.tier, active, sort: t.sort },
    });
    if (auditError)
      console.warn(`[admin] audit failed code=${auditError.code ?? "unknown"}`);
  }
  done("/admin/modeles-cv", !error);
}
