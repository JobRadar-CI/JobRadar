"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { normalizeIvorianPhone } from "@/lib/validation/auth";
import { returnPath } from "./billing";
import { paymentProvider } from "./index";
import { webhookSecret } from "./signature";
import { isOperator } from "./types";

const PAGE = "/profil/abonnement";
const planCode = z.string().regex(/^[a-z]{2,20}$/);

async function baseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** "?depuis=…" kept through the whole payment, so "Continuer" goes back where the user was. */
function depuisQuery(formData: FormData): string {
  const raw = formData.get("depuis");
  const path = returnPath(typeof raw === "string" ? raw : null, "");
  return path ? `&depuis=${encodeURIComponent(path)}` : "";
}

/** Result screen of a payment. */
async function resultUrl(ref: string, depuis: string): Promise<string> {
  return `${PAGE}/resultat?ref=${ref}${depuis}`;
}

/** "Payer 3 000 FCFA": creates the pending payment, then sends the user to the provider. */
export async function startCheckoutAction(formData: FormData) {
  const plan = planCode.safeParse(formData.get("plan"));
  const operator = formData.get("operator");
  const depuis = depuisQuery(formData);
  if (!plan.success || !isOperator(operator))
    redirect(`${PAGE}?erreur=choix${depuis}`);
  const rawPhone = formData.get("phone");
  const phone =
    typeof rawPhone === "string" ? normalizeIvorianPhone(rawPhone) : null;
  if (!phone) redirect(`${PAGE}?erreur=numero${depuis}#choisir`);
  const provider = paymentProvider();
  if (!provider) redirect(`${PAGE}?erreur=indisponible${depuis}`);
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${PAGE}`);

  const { data, error } = await s.db.rpc("start_payment", {
    p_plan: plan.data,
    p_provider: provider.name,
    p_operator: operator,
  });
  const payment = data?.[0];
  if (error || !payment) {
    redirect(
      `${PAGE}?erreur=${error?.code === "54000" ? "trop" : "paiement"}${depuis}`,
    );
  }
  const base = await baseUrl();
  const [{ data: offer }, { data: profile }] = await Promise.all([
    s.db.from("plans").select("name").eq("code", plan.data).maybeSingle(),
    s.db
      .from("profiles")
      .select("full_name")
      .eq("user_id", s.userId)
      .maybeSingle(),
  ]);
  const secret = webhookSecret();
  let redirectUrl: string;
  try {
    ({ redirectUrl } = await provider.createCheckout({
      providerRef: payment.provider_ref,
      amountFcfa: payment.amount_fcfa,
      planName: `JobRadar ${offer?.name ?? plan.data}`,
      operator,
      customerPhone: phone,
      customerName: profile?.full_name?.trim() || "Client JobRadar",
      returnUrl: `${base}${await resultUrl(payment.provider_ref, depuis)}`,
      notifyUrl: `${base}/api/payments/webhook${secret ? `?cle=${encodeURIComponent(secret)}` : ""}`,
    }));
  } catch (error) {
    console.warn(
      `[payments] checkout failed provider=${provider.name}: ${error instanceof Error ? error.message.slice(0, 120) : "unknown"}`,
    );
    redirect(`${PAGE}?erreur=paiement${depuis}`);
  }
  redirect(redirectUrl);
}

/**
 * Production before a payment provider is wired: "Me prévenir à l'ouverture".
 * Records the chosen plan and operator (once per plan).
 */
export async function joinWaitlistAction(formData: FormData) {
  const plan = planCode.safeParse(formData.get("plan"));
  const operator = formData.get("operator");
  const depuis = depuisQuery(formData);
  if (!plan.success) redirect(`${PAGE}?erreur=choix${depuis}`);
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${PAGE}`);
  const { error } = await s.db.from("payment_waitlist").upsert(
    {
      user_id: s.userId,
      plan: plan.data,
      operator: isOperator(operator) ? operator : null,
    },
    { onConflict: "user_id,plan" },
  );
  redirect(`${PAGE}?${error ? "erreur=attente" : "attente=ok"}${depuis}`);
}
