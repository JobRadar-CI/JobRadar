"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "./guard";

const PATH = "/admin/annonces";

function done(ok: boolean, code?: string): never {
  revalidatePath(PATH);
  // Every page shows the banner: refresh the cached public pages too.
  revalidatePath("/", "layout");
  redirect(`${PATH}?ok=${ok ? "1" : "0"}${code ? `&code=${code}` : ""}`);
}

const createSchema = z
  .object({
    message: z.string().trim().min(5).max(200),
    tone: z.enum(["info", "warning"]),
    days: z.coerce.number().int().min(1).max(60),
    linkHref: z
      .string()
      .trim()
      .regex(/^(\/[A-Za-z0-9/_?=&%-]{0,200})?$/),
    linkLabel: z.string().trim().max(40),
  })
  .refine((v) => !v.linkHref === !v.linkLabel, { path: ["linkLabel"] });

/** Publishes a banner for N days (the latest live one is shown). Journalised in base. */
export async function createAnnouncementAction(formData: FormData) {
  const parsed = createSchema.safeParse({
    message: formData.get("message"),
    tone: formData.get("tone"),
    days: formData.get("days"),
    linkHref: String(formData.get("linkHref") ?? ""),
    linkLabel: String(formData.get("linkLabel") ?? ""),
  });
  if (!parsed.success) done(false, "saisie");
  const v = parsed.data;
  const s = await requireStaff("announcements");
  const { error } = await s.db.from("announcements").insert({
    message: v.message,
    tone: v.tone,
    link_href: v.linkHref || null,
    link_label: v.linkLabel || null,
    ends_at: new Date(Date.now() + v.days * 86_400_000).toISOString(),
  });
  if (error)
    console.warn(`[admin] announcement failed code=${error.code ?? "unknown"}`);
  done(!error);
}

/** Ends a banner now. */
export async function endAnnouncementAction(formData: FormData) {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) done(false);
  const s = await requireStaff("announcements");
  const { error } = await s.db
    .from("announcements")
    .update({ ends_at: new Date().toISOString() })
    .eq("id", id.data)
    .gt("ends_at", new Date().toISOString());
  done(!error);
}
