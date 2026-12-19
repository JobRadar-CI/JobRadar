import { z } from "zod";
import type {
  CheckoutInput,
  PaymentProvider,
  ProviderStatus,
  VerifiedPayment,
} from "./types";

/**
 * MoneyFusion (FusionPay) adapter, written from the official docs
 * (https://docs.moneyfusion.net/fr/webapi, read 2026-12-19):
 *
 * - create: POST to the merchant's own "API URL" (generated in the MoneyFusion
 *   dashboard, kept in MONEYFUSION_API_URL like a secret) with totalPrice, article,
 *   numeroSend, nomclient, personal_Info, return_url, webhook_url. The answer gives
 *   a `token` and the payment page `url`.
 * - status: GET https://pay.moneyfusion.net/paiementNotif/{token}; data.statut is
 *   "pending" | "paid" | "failure" | "no paid".
 * - webhook: POST to webhook_url with `event` (payin.session.pending | completed |
 *   cancelled) and `tokenPay`. The docs give no signature, so a notification is
 *   only a hint: the status is always fetched again from MoneyFusion, and the
 *   payment must point back to this site (return_url) and carry our reference and
 *   at least the expected amount before a pass is activated.
 */
export const MONEYFUSION_STATUS_URL =
  "https://pay.moneyfusion.net/paiementNotif/";
const TIMEOUT_MS = 15_000;

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

const createResponse = z.object({
  statut: z.boolean(),
  token: z.string().min(1).optional(),
  url: z.string().url().optional(),
  message: z.string().optional(),
});

const personalInfo = z
  .array(z.record(z.string(), z.unknown()))
  .nullish()
  .transform((items) => items ?? []);

const statusResponse = z.object({
  statut: z.boolean(),
  data: z
    .object({
      tokenPay: z.string().optional(),
      statut: z.string(),
      Montant: z.coerce.number().optional(),
      frais: z.coerce.number().nullish(),
      personal_Info: personalInfo,
      return_url: z.string().nullish(),
      moyen: z.string().nullish(),
      numeroTransaction: z.string().nullish(),
    })
    .nullish(),
});

const webhookBody = z.object({
  event: z.string().optional(),
  tokenPay: z.string().regex(/^[A-Za-z0-9_-]{6,128}$/),
});

/** Our payment reference (start_payment): "JR" + 20 hexadecimal characters. */
const OUR_REF = /^JR[0-9A-F]{20}$/;

/** "+2250708123456" → "0708123456": MoneyFusion's examples use the local number. */
export function localPhone(e164: string): string {
  return e164.replace(/^\+225/, "");
}

function mapStatus(statut: string, cancelled: boolean): ProviderStatus {
  switch (statut.trim().toLowerCase()) {
    case "paid":
      return "paid";
    case "failure":
      return "failed";
    // "no paid" is also the state before the customer confirms: final only once
    // MoneyFusion reports the session as cancelled.
    case "no paid":
      return cancelled ? "failed" : "pending";
    default:
      return "pending";
  }
}

/** The return_url we sent points to this site's result page for this reference. */
function returnUrlMatches(
  returnUrl: string | null | undefined,
  providerRef: string,
  appUrl: string | undefined,
): boolean {
  if (!returnUrl || !appUrl) return false;
  try {
    const got = new URL(returnUrl);
    const ours = new URL(appUrl);
    return (
      got.host === ours.host &&
      got.pathname === "/profil/abonnement/resultat" &&
      got.searchParams.get("ref") === providerRef
    );
  } catch {
    return false;
  }
}

async function withTimeout(
  fetchImpl: Fetch,
  url: string,
  init: RequestInit,
): Promise<Response> {
  return fetchImpl(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

export function createMoneyFusionProvider(
  env: Env = process.env,
  fetchImpl: Fetch = fetch,
): PaymentProvider | null {
  const apiUrl = env.MONEYFUSION_API_URL?.trim();
  if (!apiUrl || !/^https:\/\//.test(apiUrl)) return null;
  const appUrl = env.NEXT_PUBLIC_APP_URL?.trim();

  return {
    name: "moneyfusion",
    test: false,

    async createCheckout(input: CheckoutInput) {
      const body = {
        totalPrice: input.amountFcfa,
        article: [{ [input.planName]: input.amountFcfa }],
        numeroSend: localPhone(input.customerPhone),
        nomclient: input.customerName,
        personal_Info: [{ ref: input.providerRef, plan: input.planName }],
        return_url: input.returnUrl,
        webhook_url: input.notifyUrl,
      };
      const res = await withTimeout(fetchImpl, apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const parsed = createResponse.safeParse(
        await res.json().catch(() => null),
      );
      if (
        !res.ok ||
        !parsed.success ||
        !parsed.data.statut ||
        !parsed.data.url
      ) {
        // MoneyFusion's message may name the caller's IP: never logged as is.
        throw new Error(`moneyfusion checkout refused: http ${res.status}`);
      }
      const url = new URL(parsed.data.url);
      if (
        url.protocol !== "https:" ||
        !url.hostname.endsWith("moneyfusion.net")
      ) {
        throw new Error("moneyfusion checkout: unexpected payment page host");
      }
      return { redirectUrl: url.toString() };
    },

    async parseWebhook(request: Request) {
      const raw = await request.json().catch(() => null);
      const parsed = webhookBody.safeParse(raw);
      if (!parsed.success) return { ok: false };
      return {
        ok: true,
        lookup: parsed.data.tokenPay,
        cancelled: parsed.data.event === "payin.session.cancelled",
      };
    },

    async verify(token: string, opts?: { cancelled?: boolean }) {
      const res = await withTimeout(
        fetchImpl,
        `${MONEYFUSION_STATUS_URL}${encodeURIComponent(token)}`,
        { method: "GET" },
      );
      if (!res.ok) throw new Error(`moneyfusion status: http ${res.status}`);
      const parsed = statusResponse.safeParse(
        await res.json().catch(() => null),
      );
      const data = parsed.success ? parsed.data.data : null;
      if (!parsed.success || !parsed.data.statut || !data) {
        throw new Error("moneyfusion status: unreadable answer");
      }
      const ref = data.personal_Info
        .map((item) => item.ref)
        .find((v): v is string => typeof v === "string" && OUR_REF.test(v));
      const status = mapStatus(data.statut, opts?.cancelled ?? false);
      const amount =
        data.Montant === undefined ? null : data.Montant + (data.frais ?? 0);
      const check = {
        provider: "moneyfusion",
        token,
        statut: data.statut,
        montant: data.Montant ?? null,
        frais: data.frais ?? null,
        moyen: data.moyen ?? null,
        transaction: data.numeroTransaction ?? null,
      };
      const result: VerifiedPayment = {
        status,
        providerRef: ref ?? null,
        amountFcfa: amount,
        // Proof that the payment was created by this site, not by another
        // MoneyFusion merchant reusing one of our references.
        trusted: !!ref && returnUrlMatches(data.return_url, ref, appUrl),
        check,
      };
      return result;
    },
  };
}
