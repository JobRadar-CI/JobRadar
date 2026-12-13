import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { verifySignature, webhookSecret } from "./signature";
import type { PaymentProvider } from "./types";

export const DEMO_SIGNATURE_HEADER = "x-jobradar-signature";
export const demoNotificationSchema = z.object({
  ref: z.string().regex(/^JR[0-9A-F]{20}$/),
});

/**
 * Demo Mobile Money provider: a test checkout page inside JobRadar where the user plays
 * the operator (accept or refuse). No money moves. It follows the real flow: signed
 * notification to the webhook, then a check of the transaction before activation.
 */
export const demoProvider: PaymentProvider = {
  name: "demo",
  test: true,

  async createCheckout(input) {
    const url = new URL("/profil/abonnement/paiement", input.returnUrl);
    url.searchParams.set("ref", input.providerRef);
    return { redirectUrl: url.toString() };
  },

  async parseWebhook(request) {
    const secret = webhookSecret();
    if (!secret) return { ok: false };
    const body = await request.text();
    if (
      !verifySignature(body, request.headers.get(DEMO_SIGNATURE_HEADER), secret)
    ) {
      return { ok: false };
    }
    let json: unknown = null;
    try {
      json = JSON.parse(body);
    } catch {
      return { ok: false };
    }
    const parsed = demoNotificationSchema.safeParse(json);
    return parsed.success
      ? { ok: true, providerRef: parsed.data.ref }
      : { ok: false };
  },

  // The "provider side" of the demo is the answer recorded on the checkout page.
  async verify(providerRef) {
    const db = createServiceClient();
    if (!db) return { status: "pending", check: { reason: "not configured" } };
    const { data } = await db
      .from("payments")
      .select("raw, provider")
      .eq("provider_ref", providerRef)
      .maybeSingle();
    const answer =
      data?.provider === "demo" && data.raw && typeof data.raw === "object"
        ? (data.raw as Record<string, unknown>).demo
        : undefined;
    if (answer === "paid") return { status: "paid", check: { demo: "paid" } };
    if (answer === "refused")
      return { status: "failed", check: { demo: "refused" } };
    return { status: "pending", check: { demo: "none" } };
  },
};
