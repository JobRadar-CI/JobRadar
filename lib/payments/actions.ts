"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { isDemoEmail } from "@/lib/demo/config";
import { returnPath } from "./billing";
import { paymentProvider } from "./index";
import { DEMO_SIGNATURE_HEADER } from "./demo";
import { sign, webhookSecret } from "./signature";
import { isOperator } from "./types";

const PAGE = "/profil/abonnement";
const planCode = z.string().regex(/^[a-z]{2,20}$/);
const providerRef = z.string().regex(/^JR[0-9A-F]{20}$/);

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
  const provider = paymentProvider();
  if (!provider) redirect(`${PAGE}?erreur=indisponible${depuis}`);
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${PAGE}`);
  const { data: claims } = await s.db.auth.getClaims();
  if (isDemoEmail(claims?.claims?.email))
    redirect(`${PAGE}?erreur=demo${depuis}`);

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
  const { data: offer } = await s.db
    .from("plans")
    .select("name")
    .eq("code", plan.data)
    .maybeSingle();
  const { redirectUrl } = await provider.createCheckout({
    providerRef: payment.provider_ref,
    amountFcfa: payment.amount_fcfa,
    planName: offer?.name ?? plan.data,
    operator,
    returnUrl: `${base}${await resultUrl(payment.provider_ref, depuis)}`,
    notifyUrl: `${base}/api/payments/webhook`,
  });
  // The demo provider's "phone" screen also needs to know where to come back.
  redirect(provider.name === "demo" ? `${redirectUrl}${depuis}` : redirectUrl);
}

/**
 * Test checkout only: the user answers as the operator would. The answer is recorded,
 * then a signed notification goes to our webhook, exactly like a real provider's.
 */
export async function demoPayAction(formData: FormData) {
  const ref = providerRef.safeParse(formData.get("ref"));
  const outcome = z
    .enum(["paid", "refused"])
    .safeParse(formData.get("outcome"));
  const depuis = depuisQuery(formData);
  if (!ref.success || !outcome.success)
    redirect(`${PAGE}?erreur=paiement${depuis}`);
  const provider = paymentProvider();
  const secret = webhookSecret();
  if (provider?.name !== "demo" || !secret)
    redirect(`${PAGE}?erreur=indisponible${depuis}`);
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${PAGE}`);

  const { data: settled } = await s.db.rpc("demo_settle_payment", {
    p_provider_ref: ref.data,
    p_outcome: outcome.data,
  });
  if (settled) {
    const body = JSON.stringify({ ref: ref.data });
    try {
      await fetch(`${await baseUrl()}/api/payments/webhook`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [DEMO_SIGNATURE_HEADER]: sign(body, secret),
        },
        body,
        cache: "no-store",
      });
    } catch {
      // The result screen shows "en vérification"; the notification can be replayed.
      console.warn("[payments] demo notification could not be sent");
    }
  }
  redirect(await resultUrl(ref.data, depuis));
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
  const { data: claims } = await s.db.auth.getClaims();
  if (isDemoEmail(claims?.claims?.email))
    redirect(`${PAGE}?erreur=demo${depuis}`);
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
