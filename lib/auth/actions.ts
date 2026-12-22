"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SIGNUPS_CLOSED, isFlagOn } from "@/lib/flags";
import { callerIp, withinWindow } from "@/lib/security/ip-limit";
import { createClient } from "@/lib/supabase/server";
import { isPhoneAuthEnabled, phoneOtpChannel } from "@/lib/supabase/env";
import {
  emailSchema,
  normalizeIvorianPhone,
  requestCodeSchema,
  safeNextPath,
  verifyCodeSchema,
} from "@/lib/validation/auth";
import { authErrorMessage } from "./errors";

export type AuthState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: string }
  | {
      status: "sent";
      channel: "email" | "phone";
      destination: string;
      sentAt: number;
    };

const TOO_MANY: AuthState = {
  status: "error",
  message: "Trop de demandes. Réessaie dans quelques minutes.",
};

/** Each send costs money or reputation: limited per caller and per destination. */
async function maySend(destination: string): Promise<boolean> {
  return (
    withinWindow(`code-ip:${await callerIp()}`, 30, 600) &&
    withinWindow(`code-to:${destination}`, 5, 600)
  );
}

const UNAVAILABLE: AuthState = {
  status: "error",
  message: "La connexion n’est pas encore ouverte. Reviens très bientôt.",
};

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Step 1: sends a sign-in link by e-mail, or a 6-digit code by SMS/WhatsApp. */
export async function requestCode(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = requestCodeSchema.safeParse(Object.fromEntries(formData));
  const recruiter = formData.get("audience") === "recruiter";
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const consentIssue = issue?.path[0] === "consent";
    return {
      status: "error",
      message:
        recruiter && consentIssue
          ? "Coche la case pour accepter les conditions d’utilisation."
          : (issue?.message ?? "Vérifie le formulaire."),
      field: String(issue?.path[0] ?? ""),
    };
  }
  const input = parsed.data;
  if (
    input.mode === "signup" &&
    !(await isFlagOn(recruiter ? "recruiters_open" : "signups_open"))
  )
    return { status: "error", message: SIGNUPS_CLOSED };

  const metadata =
    input.mode === "signup"
      ? recruiter
        ? { full_name: input.fullName }
        : { full_name: input.fullName, consent_ai: "true" }
      : undefined;
  const shouldCreateUser = input.mode === "signup";
  const next = safeNextPath(formData.get("next"));

  if (input.channel === "phone") {
    if (!isPhoneAuthEnabled()) {
      return {
        status: "error",
        message: "L’envoi par SMS arrive bientôt. Utilise ton e-mail.",
        field: "contact",
      };
    }
    const phone = normalizeIvorianPhone(input.contact);
    if (!phone) {
      return {
        status: "error",
        message:
          "Numéro ivoirien attendu : 10 chiffres, par exemple 07 08 12 34 56.",
        field: "contact",
      };
    }
    const supabase = await createClient();
    if (!supabase) return UNAVAILABLE;
    if (!(await maySend(phone))) return TOO_MANY;
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: {
        shouldCreateUser,
        data: metadata,
        channel: phoneOtpChannel(),
      },
    });
    if (error) return { status: "error", message: authErrorMessage(error) };
    return {
      status: "sent",
      channel: "phone",
      destination: phone,
      sentAt: Date.now(),
    };
  }

  const email = emailSchema.safeParse(input.contact.toLowerCase());
  if (!email.success) {
    return {
      status: "error",
      message: email.error.issues[0]?.message ?? "E-mail invalide.",
      field: "contact",
    };
  }
  const supabase = await createClient();
  if (!supabase) return UNAVAILABLE;
  if (!(await maySend(email.data))) return TOO_MANY;
  const origin = await siteOrigin();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: {
      shouldCreateUser,
      data: metadata,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { status: "error", message: authErrorMessage(error) };
  return {
    status: "sent",
    channel: "email",
    destination: email.data,
    sentAt: Date.now(),
  };
}

/** Step 2 (phone): checks the 6-digit code, then opens the signed-in area. */
export async function verifyPhoneCode(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = verifyCodeSchema.safeParse({
    phone: formData.get("phone"),
    token: formData.get("token"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Code invalide.",
      field: "token",
    };
  }
  const supabase = await createClient();
  if (!supabase) return UNAVAILABLE;
  const { error } = await supabase.auth.verifyOtp({
    ...parsed.data,
    type: "sms",
  });
  if (error)
    return {
      status: "error",
      message: authErrorMessage(error),
      field: "token",
    };
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}

export type ProfileState = {
  status: "idle" | "saved" | "error";
  message?: string;
};

/** Deletes the CV files, then the account (every personal row cascades). */
export async function deleteAccount(): Promise<ProfileState> {
  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "Service indisponible." };
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/connexion");
  const paths: string[] = [];
  const walk = async (prefix: string) => {
    const { data: entries } = await supabase.storage
      .from("cv")
      .list(prefix, { limit: 1000 });
    for (const entry of entries ?? []) {
      const path = `${prefix}/${entry.name}`;
      if (entry.id) paths.push(path);
      else await walk(path);
    }
  };
  await walk(userId);
  if (paths.length) {
    const { error } = await supabase.storage.from("cv").remove(paths);
    if (error)
      return {
        status: "error",
        message: "Suppression des fichiers impossible. Réessaie.",
      };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error)
    return {
      status: "error",
      message: "Suppression du compte impossible. Réessaie.",
    };
  await supabase.auth.signOut();
  redirect("/?compte=supprime");
}
