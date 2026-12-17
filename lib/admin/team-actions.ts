"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "./guard";
import { STAFF_ROLES } from "./roles";

const uuid = z.uuid();

function done(path: string, ok: boolean, code?: string): never {
  revalidatePath(path);
  redirect(`${path}?ok=${ok ? "1" : "0"}${code ? `&code=${code}` : ""}`);
}

/** Suspends or reactivates an account (journalised by the database function). */
export async function setSuspendedAction(formData: FormData) {
  const userId = uuid.safeParse(formData.get("userId"));
  if (!userId.success) done("/admin/utilisateurs", false);
  const s = await requireAdmin();
  const { error } = await s.db.rpc("admin_set_suspended", {
    p_user_id: userId.data!,
    p_suspend: formData.get("suspend") === "1",
  });
  if (error)
    console.warn(`[admin] suspend failed code=${error.code ?? "unknown"}`);
  done("/admin/utilisateurs", !error);
}

const roleInput = z.enum(["candidate", ...STAFF_ROLES]);

/** Changes the back-office role of a member ("candidate" removes them from the team). */
export async function setRoleAction(formData: FormData) {
  const userId = uuid.safeParse(formData.get("userId"));
  const role = roleInput.safeParse(formData.get("role"));
  if (!userId.success || !role.success) done("/admin/equipe", false);
  const s = await requireAdmin();
  const { error } = await s.db.rpc("admin_set_role", {
    p_user_id: userId.data!,
    p_role: role.data!,
  });
  if (error)
    console.warn(`[admin] role failed code=${error.code ?? "unknown"}`);
  done("/admin/equipe", !error);
}

/** Adds an existing account to the team, found by e-mail. */
export async function addMemberAction(formData: FormData) {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim());
  const role = z.enum(STAFF_ROLES).safeParse(formData.get("role"));
  if (!email.success || !role.success) done("/admin/equipe", false, "saisie");
  const s = await requireAdmin();
  const { error } = await s.db.rpc("admin_set_role_by_email", {
    p_email: email.data!,
    p_role: role.data!,
  });
  if (error)
    console.warn(`[admin] add member failed code=${error.code ?? "unknown"}`);
  done(
    "/admin/equipe",
    !error,
    error?.code === "P0002"
      ? "inconnu"
      : error?.code === "22023"
        ? "refus"
        : undefined,
  );
}

/** Switches a feature flag (journalised by a database trigger). */
export async function setFlagAction(formData: FormData) {
  const key = z
    .string()
    .regex(/^[a-z_]{3,40}$/)
    .safeParse(formData.get("key"));
  if (!key.success) done("/admin/parametres", false);
  const s = await requireAdmin();
  const { error } = await s.db
    .from("feature_flags")
    .update({ enabled: formData.get("enabled") === "1" })
    .eq("key", key.data!);
  if (error)
    console.warn(`[admin] flag failed code=${error.code ?? "unknown"}`);
  revalidatePath("/", "layout");
  done("/admin/parametres", !error);
}

const testimonialSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  city: z.string().trim().max(60).optional(),
  roleLabel: z.string().trim().max(80).optional(),
  quote: z.string().trim().min(10).max(400),
  consentAt: z.iso.date(),
  consent: z.literal("on"),
});

async function audit(
  db: Awaited<ReturnType<typeof requireAdmin>>["db"],
  action: string,
  target: string,
) {
  const { error } = await db.rpc("log_admin_action", {
    p_action: action,
    p_target: target,
    p_meta: {},
  });
  if (error)
    console.warn(`[admin] audit failed code=${error.code ?? "unknown"}`);
}

/** Records a real testimonial, unpublished, with the date of the person's consent. */
export async function createTestimonialAction(formData: FormData) {
  const parsed = testimonialSchema.safeParse({
    fullName: formData.get("fullName"),
    city: formData.get("city") || undefined,
    roleLabel: formData.get("roleLabel") || undefined,
    quote: formData.get("quote"),
    consentAt: formData.get("consentAt"),
    consent: formData.get("consent"),
  });
  if (!parsed.success) done("/admin/temoignages", false, "saisie");
  const s = await requireAdmin();
  const t = parsed.data!;
  const { data, error } = await s.db
    .from("testimonials")
    .insert({
      full_name: t.fullName,
      city: t.city ?? null,
      role_label: t.roleLabel ?? null,
      quote: t.quote,
      consent_at: t.consentAt,
    })
    .select("id")
    .single();
  if (data) await audit(s.db, "testimonial.created", data.id);
  done("/admin/temoignages", !error);
}

/** Publishes, hides or deletes a testimonial. */
export async function updateTestimonialAction(formData: FormData) {
  const id = uuid.safeParse(formData.get("id"));
  const op = z
    .enum(["publish", "unpublish", "delete"])
    .safeParse(formData.get("op"));
  if (!id.success || !op.success) done("/admin/temoignages", false);
  const s = await requireAdmin();
  const { error } =
    op.data === "delete"
      ? await s.db.from("testimonials").delete().eq("id", id.data!)
      : await s.db
          .from("testimonials")
          .update({ published: op.data === "publish" })
          .eq("id", id.data!);
  if (!error)
    await audit(
      s.db,
      op.data === "delete"
        ? "testimonial.deleted"
        : op.data === "publish"
          ? "testimonial.published"
          : "testimonial.unpublished",
      id.data!,
    );
  revalidatePath("/");
  done("/admin/temoignages", !error);
}
