"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { staffSession } from "./guard";

export type MfaState =
  | { status: "idle" }
  | { status: "enrolling"; factorId: string; qr: string; secret: string }
  | {
      status: "error";
      message: string;
      factorId?: string;
      qr?: string;
      secret?: string;
    };

const codeSchema = z.object({
  factorId: z.uuid(),
  code: z.string().regex(/^\d{6}$/, { error: "Le code a 6 chiffres." }),
});

/** Starts a TOTP enrolment: removes unfinished ones, returns the QR code to scan. */
export async function startTotpEnrolment(): Promise<MfaState> {
  const s = await staffSession();
  const { data: factors } = await s.db.auth.mfa.listFactors();
  for (const f of factors?.all ?? [])
    if (f.factor_type === "totp" && f.status !== "verified")
      await s.db.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await s.db.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "JobRadar back-office",
    issuer: "JobRadar",
  });
  if (error || !data)
    return {
      status: "error",
      message: "La double vérification n’a pas pu démarrer. Réessaie.",
    };
  return {
    status: "enrolling",
    factorId: data.id,
    qr: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

/**
 * Checks a 6-digit code (enrolment or sign-in). 5 tries per 15 minutes, then wait.
 * On success the session moves to the two-step level (aal2) and the back-office opens.
 */
export async function verifyTotpCode(
  prev: MfaState,
  formData: FormData,
): Promise<MfaState> {
  const keep =
    prev.status === "enrolling" || prev.status === "error"
      ? { factorId: prev.factorId, qr: prev.qr, secret: prev.secret }
      : {};
  const parsed = codeSchema.safeParse({
    factorId: formData.get("factorId"),
    code: String(formData.get("code") ?? "").replace(/\s/g, ""),
  });
  if (!parsed.success)
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Code invalide.",
      ...keep,
    };
  const s = await staffSession();
  const { data: allowed } = await s.db.rpc("hit_rate_limit", {
    p_action: "admin_mfa",
    p_max: 5,
    p_window_seconds: 900,
  });
  if (allowed === false)
    return {
      status: "error",
      message: "Trop d’essais. Réessaie dans 15 minutes.",
      ...keep,
    };
  const { error } = await s.db.auth.mfa.challengeAndVerify({
    factorId: parsed.data.factorId,
    code: parsed.data.code,
  });
  if (error) {
    console.warn(`[admin] mfa verify failed code=${error.code ?? "unknown"}`);
    return {
      status: "error",
      message: "Code incorrect ou expiré. Vérifie l’heure de ton téléphone.",
      ...keep,
    };
  }
  redirect("/admin");
}
