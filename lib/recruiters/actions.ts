"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { emailSender } from "@/lib/notifications/email";
import { withinRateLimit } from "@/lib/security/rate-limit";
import { getAccount, getRecruiterSpace } from "./queries";
import {
  companyEditSchema,
  companyRegistrationSchema,
  inviteSchema,
  LOGO_MAX_BYTES,
  recruiterAccountSchema,
  registrationError,
  sniffImage,
} from "./schema";

export type RecruiterFormState =
  | { status: "idle" }
  | { status: "ok"; message: string; link?: string }
  | { status: "error"; message: string; field?: string };

const fields = (form: FormData) =>
  Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

function firstIssue(error: z.ZodError): RecruiterFormState {
  const issue = error.issues[0];
  return {
    status: "error",
    message: issue?.message ?? "Vérifie le formulaire.",
    field: issue ? String(issue.path[0] ?? "") : undefined,
  };
}

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Turns the signed-in account into a recruiter and creates its company (pending). */
const DEMO_REFUSAL: RecruiterFormState = {
  status: "error",
  message:
    "Pas disponible dans la démo recruteur. Crée ton propre espace pour le faire.",
};

export async function registerCompany(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const parsed = companyRegistrationSchema.safeParse(fields(form));
  if (!parsed.success) return firstIssue(parsed.error);
  const account = await getAccount();
  if (!account)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  if (account.isDemo)
    return {
      status: "error",
      message: "Le compte de démonstration ne peut pas créer d’entreprise.",
    };
  const v = parsed.data;
  const { error } = await account.db.rpc("register_company", {
    p_name: v.name,
    p_sector: v.sector,
    p_size: v.size,
    p_city: v.city,
    p_website: v.website ?? "",
    p_rccm: v.rccm ?? "",
    p_full_name: v.fullName,
    // Generated RPC types mark every argument as non-null; SQL accepts null here.
    p_phone: v.phone ?? (null as unknown as string),
    p_job_title: v.jobTitle ?? "",
  });
  if (error)
    return { status: "error", message: registrationError(error.message) };
  redirect("/recrutement?bienvenue=1");
}

/** The owner updates the company's presentation. */
export async function updateCompany(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const parsed = companyEditSchema.safeParse(fields(form));
  if (!parsed.success) return firstIssue(parsed.error);
  const space = await getRecruiterSpace();
  if (space?.company.isDemo) return DEMO_REFUSAL;
  if (!space || space.membership.role !== "owner")
    return {
      status: "error",
      message: "Seul le responsable du compte peut modifier l’entreprise.",
    };
  const v = parsed.data;
  const { error } = await space.db
    .from("companies")
    .update({
      name: v.name,
      sector: v.sector,
      size: v.size,
      city: v.city,
      website: v.website,
      rccm: v.rccm,
      description: v.description,
      benefits: v.benefits,
    })
    .eq("id", space.company.id);
  if (error)
    return { status: "error", message: "Ça n’a pas marché. Réessaie." };
  revalidatePath("/recrutement", "layout");
  const renamed =
    space.company.status !== "pending" &&
    (v.name !== space.company.name || v.rccm !== space.company.rccm);
  return {
    status: "ok",
    message: renamed
      ? "Enregistré. Le nom ou le RCCM a changé : l’entreprise repasse en vérification."
      : "Enregistré.",
  };
}

/** Logo: PNG, JPEG or WebP, 1 Mo at most, type read from the file's bytes. */
export async function uploadLogo(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0)
    return { status: "error", message: "Choisis une image." };
  if (file.size > LOGO_MAX_BYTES)
    return {
      status: "error",
      message: "L’image dépasse 1 Mo. Choisis-en une plus légère.",
    };
  const space = await getRecruiterSpace();
  if (space?.company.isDemo) return DEMO_REFUSAL;
  if (!space || space.membership.role !== "owner")
    return {
      status: "error",
      message: "Seul le responsable du compte peut changer le logo.",
    };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind)
    return { status: "error", message: "Image PNG, JPEG ou WebP attendue." };
  const path = `${space.company.id}/logo-${Date.now()}.${kind}`;
  const upload = await space.db.storage.from("logos").upload(path, bytes, {
    contentType: kind === "jpg" ? "image/jpeg" : `image/${kind}`,
    upsert: false,
    cacheControl: "31536000",
  });
  if (upload.error)
    return {
      status: "error",
      message: "Le logo n’a pas pu être envoyé. Réessaie.",
    };
  const { data: before } = await space.db
    .from("companies")
    .select("logo_path")
    .eq("id", space.company.id)
    .maybeSingle();
  const { error } = await space.db
    .from("companies")
    .update({ logo_path: path })
    .eq("id", space.company.id);
  if (error) {
    await space.db.storage.from("logos").remove([path]);
    return { status: "error", message: "Ça n’a pas marché. Réessaie." };
  }
  if (before?.logo_path)
    await space.db.storage.from("logos").remove([before.logo_path]);
  revalidatePath("/recrutement", "layout");
  return { status: "ok", message: "Logo enregistré." };
}

/** The owner invites a colleague. While e-mails are simulated, the link is shown. */
export async function inviteMember(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const parsed = inviteSchema.safeParse({
    email: String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
  });
  if (!parsed.success) return firstIssue(parsed.error);
  const space = await getRecruiterSpace();
  if (space?.company.isDemo) return DEMO_REFUSAL;
  if (!space || space.membership.role !== "owner")
    return {
      status: "error",
      message: "Seul le responsable du compte peut inviter.",
    };
  if (!(await withinRateLimit(space.db, "company_invite")))
    return {
      status: "error",
      message: "Beaucoup d’invitations d’un coup. Patiente un peu.",
    };
  const { data, error } = await space.db
    .from("company_invitations")
    .insert({
      company_id: space.company.id,
      email: parsed.data.email,
      invited_by: space.userId,
    })
    .select("token")
    .single();
  if (error || !data)
    return {
      status: "error",
      message:
        error?.code === "23505"
          ? "Cette personne a déjà une invitation en attente."
          : "Ça n’a pas marché. Réessaie.",
    };
  const link = `${await siteOrigin()}/recruteurs/invitation/${data.token}`;
  await emailSender()?.send({
    to: parsed.data.email,
    subject: `Rejoins ${space.company.name} sur JobRadar`,
    text: `Tu es invité(e) à rejoindre l’espace recruteur de ${space.company.name} sur JobRadar : ${link}`,
  });
  revalidatePath("/recrutement/entreprise");
  return {
    status: "ok",
    message: "Invitation créée. Envoie-lui ce lien (valable 14 jours) :",
    link,
  };
}

const idSchema = z.uuid();

export async function cancelInvitation(form: FormData) {
  const id = idSchema.safeParse(form.get("id"));
  const space = await getRecruiterSpace();
  if (id.success && space && !space.company.isDemo)
    await space.db.from("company_invitations").delete().eq("id", id.data);
  revalidatePath("/recrutement/entreprise");
  redirect("/recrutement/entreprise?ok=invitation");
}

export async function removeMember(form: FormData) {
  const id = idSchema.safeParse(form.get("id"));
  const space = await getRecruiterSpace();
  if (id.success && space && !space.company.isDemo)
    await space.db.from("company_members").delete().eq("id", id.data);
  revalidatePath("/recrutement/entreprise");
  redirect("/recrutement/entreprise?ok=membre");
}

export async function acceptInvitation(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const token = z
    .string()
    .regex(/^[0-9a-f]{48}$/)
    .safeParse(form.get("token"));
  if (!token.success)
    return {
      status: "error",
      message: registrationError("invalid_invitation"),
    };
  const account = await getAccount();
  if (!account)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  const { error } = await account.db.rpc("accept_company_invitation", {
    p_token: token.data,
  });
  if (error)
    return { status: "error", message: registrationError(error.message) };
  redirect("/recrutement?bienvenue=1");
}

/** The recruiter's own name and phone. */
export async function updateRecruiterAccount(
  _prev: RecruiterFormState,
  form: FormData,
): Promise<RecruiterFormState> {
  const parsed = recruiterAccountSchema.safeParse(fields(form));
  if (!parsed.success) return firstIssue(parsed.error);
  const space = await getRecruiterSpace();
  if (!space)
    return { status: "error", message: "Ta session a expiré. Reconnecte-toi." };
  if (space.company.isDemo) return DEMO_REFUSAL;
  const { error } = await space.db
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("user_id", space.userId);
  if (error)
    return { status: "error", message: "Ça n’a pas marché. Réessaie." };
  revalidatePath("/recrutement", "layout");
  return { status: "ok", message: "Enregistré." };
}
