"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { userSession } from "@/lib/applications/queries";
import { paymentProvider } from "./index";
import { DEMO_SIGNATURE_HEADER } from "./demo";
import { sign, webhookSecret } from "./signature";
import { isOperator } from "./types";

const PAGE = "/profil/abonnement";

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

/** "Payer 3 000 FCFA": creates the pending payment, then sends the user to the provider. */
export async function startCheckoutAction(formData: FormData) {
  const plan = z.enum(["week", "month"]).safeParse(formData.get("plan"));
  const operator = formData.get("operator");
  if (!plan.success || !isOperator(operator)) redirect(`${PAGE}?erreur=choix`);
  const provider = paymentProvider();
  if (!provider) redirect(`${PAGE}?erreur=indisponible`);
  const s = await userSession();
  if (!s) redirect(`/connexion?next=${PAGE}`);

  const { data, error } = await s.db.rpc("start_payment", {
    p_plan: plan.data,
    p_provider: provider.name,
    p_operator: operator,
  });
  const payment = data?.[0];
  if (error || !payment) {
    redirect(`${PAGE}?erreur=${error?.code === "54000" ? "trop" : "paiement"}`);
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
    returnUrl: `${base}${PAGE}?paiement=${payment.provider_ref}`,
    notifyUrl: `${base}/api/payments/webhook`,
  });
  redirect(redirectUrl);
}

/**
 * Test checkout only: the user answers as the operator would. The answer is recorded,
 * then a signed notification goes to our webhook, exactly like a real provider's.
 */
export async function demoPayAction(formData: FormData) {
  const ref = z
    .string()
    .regex(/^JR[0-9A-F]{20}$/)
    .safeParse(formData.get("ref"));
  const outcome = z
    .enum(["paid", "refused"])
    .safeParse(formData.get("outcome"));
  if (!ref.success || !outcome.success) redirect(`${PAGE}?erreur=paiement`);
  const provider = paymentProvider();
  const secret = webhookSecret();
  if (provider?.name !== "demo" || !secret)
    redirect(`${PAGE}?erreur=indisponible`);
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
      // The page shows "en cours de vérification"; the notification can be replayed.
      console.warn("[payments] demo notification could not be sent");
    }
  }
  redirect(`${PAGE}?paiement=${ref.data}`);
}
