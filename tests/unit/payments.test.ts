import { describe, expect, it, vi } from "vitest";
import { paymentProvider } from "@/lib/payments";
import { passEnd } from "@/lib/payments/billing";
import {
  createMoneyFusionProvider,
  localPhone,
} from "@/lib/payments/moneyfusion";
import {
  sign,
  verifySignature,
  webhookKeyMatches,
  webhookSecret,
} from "@/lib/payments/signature";
import { isOperator } from "@/lib/payments/types";
import { processNotification } from "@/lib/payments/webhook";

const DAY = 86_400_000;

describe("pass dates", () => {
  const now = new Date("2026-12-13T10:00:00Z");

  it("starts now when no pass is running", () => {
    expect(passEnd(null, 7, now).getTime()).toBe(now.getTime() + 7 * DAY);
  });

  it("starts now when the last pass has ended", () => {
    const ended = new Date(now.getTime() - DAY);
    expect(passEnd(ended, 30, now).getTime()).toBe(now.getTime() + 30 * DAY);
  });

  it("extends a running pass instead of overlapping it", () => {
    const running = new Date(now.getTime() + 3 * DAY);
    expect(passEnd(running, 7, now).getTime()).toBe(now.getTime() + 10 * DAY);
  });
});

describe("webhook signature", () => {
  const secret = "a-test-secret-of-32-characters!!";
  const body = JSON.stringify({ ref: "JR0123456789ABCDEF0123" });

  it("accepts the right signature", () => {
    expect(verifySignature(body, sign(body, secret), secret)).toBe(true);
  });

  it("refuses a wrong, missing or malformed signature", () => {
    expect(
      verifySignature(body, sign(body, "another-secret-123456"), secret),
    ).toBe(false);
    expect(verifySignature(body, null, secret)).toBe(false);
    expect(verifySignature(body, "zz", secret)).toBe(false);
  });

  it("refuses a body changed after signing", () => {
    const sig = sign(body, secret);
    expect(verifySignature(body.replace("0123", "9999"), sig, secret)).toBe(
      false,
    );
  });

  it("needs a secret of at least 16 characters", () => {
    expect(webhookSecret({})).toBeNull();
    expect(webhookSecret({ PAYMENT_WEBHOOK_SECRET: "short" })).toBeNull();
    expect(webhookSecret({ PAYMENT_WEBHOOK_SECRET: secret })).toBe(secret);
  });
});

describe("payment provider choice", () => {
  it("sells nothing without a configured provider (waiting list)", () => {
    expect(paymentProvider({})).toBeNull();
    expect(paymentProvider({ VERCEL_ENV: "preview" })).toBeNull();
    expect(paymentProvider({ VERCEL_ENV: "production" })).toBeNull();
  });

  it("has no simulated provider any more", () => {
    expect(paymentProvider({ PAYMENT_PROVIDER: "demo" })).toBeNull();
    expect(
      paymentProvider({ VERCEL_ENV: "production", PAYMENT_PROVIDER: "demo" }),
    ).toBeNull();
  });

  it("ignores an unknown provider", () => {
    expect(paymentProvider({ PAYMENT_PROVIDER: "cinetpay" })).toBeNull();
  });

  it("offers MoneyFusion only once its API URL and the secret are set", () => {
    const base = {
      VERCEL_ENV: "production",
      PAYMENT_PROVIDER: "moneyfusion",
      MONEYFUSION_API_URL: "https://www.pay.moneyfusion.net/app/abc/pay/",
      PAYMENT_WEBHOOK_SECRET: "a-test-secret-of-32-characters!!",
    };
    expect(paymentProvider(base)?.name).toBe("moneyfusion");
    expect(
      paymentProvider({ ...base, MONEYFUSION_API_URL: undefined }),
    ).toBeNull();
    expect(
      paymentProvider({
        ...base,
        MONEYFUSION_API_URL: "http://not-https.example",
      }),
    ).toBeNull();
    expect(
      paymentProvider({ ...base, PAYMENT_WEBHOOK_SECRET: undefined }),
    ).toBeNull();
    expect(
      paymentProvider({ ...base, PAYMENT_WEBHOOK_SECRET: "short" }),
    ).toBeNull();
  });
});

describe("webhook key", () => {
  const secret = "a-test-secret-of-32-characters!!";
  const env = { PAYMENT_WEBHOOK_SECRET: secret };

  it("accepts the key we put in the notification URL", () => {
    expect(webhookKeyMatches(secret, env)).toBe(true);
  });

  it("refuses a missing or wrong key once a secret is set", () => {
    expect(webhookKeyMatches(null, env)).toBe(false);
    expect(webhookKeyMatches("wrong", env)).toBe(false);
  });

  it("refuses everything when no secret is set", () => {
    expect(webhookKeyMatches(null, {})).toBe(false);
    expect(webhookKeyMatches(secret, {})).toBe(false);
  });
});

describe("webhook processing", () => {
  const ref = "JR0123456789ABCDEF0123";
  const provider = (verified: Record<string, unknown>) => ({
    name: "moneyfusion",
    verify: vi.fn().mockResolvedValue({
      providerRef: ref,
      amountFcfa: 3000,
      trusted: true,
      check: { statut: "paid" },
      ...verified,
    }),
  });
  const db = (
    result: string,
    payment: { amount_fcfa: number; provider: string } | null = {
      amount_fcfa: 3000,
      provider: "moneyfusion",
    },
  ) => {
    const rpc = vi.fn().mockResolvedValue({ data: result, error: null });
    const maybeSingle = vi
      .fn()
      .mockResolvedValue({ data: payment, error: null });
    const from = vi.fn(() => ({
      select: () => ({ eq: () => ({ maybeSingle }) }),
    }));
    return { rpc, client: { rpc, from } as never };
  };

  it("activates only after the provider confirms the payment", async () => {
    const { rpc, client } = db("activated");
    const p = provider({ status: "paid" });
    await expect(processNotification(p, client, "tok123")).resolves.toBe(
      "activated",
    );
    expect(p.verify).toHaveBeenCalledWith("tok123", {});
    expect(rpc).toHaveBeenCalledWith("activate_payment", {
      p_provider_ref: ref,
      p_check: { statut: "paid" },
    });
  });

  it("is idempotent: a repeated notification reports 'already'", async () => {
    const { client } = db("already");
    await expect(
      processNotification(provider({ status: "paid" }), client, "tok123"),
    ).resolves.toBe("already");
  });

  it("records a refused payment without activating anything", async () => {
    const { rpc, client } = db("failed");
    await expect(
      processNotification(provider({ status: "failed" }), client, "tok123"),
    ).resolves.toBe("failed");
    expect(rpc).toHaveBeenCalledWith("fail_payment", expect.anything());
  });

  it("does nothing while the provider has no answer", async () => {
    const { rpc, client } = db("activated");
    await expect(
      processNotification(provider({ status: "pending" }), client, "tok123"),
    ).resolves.toBe("pending");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses a payment that did not come from this site", async () => {
    const { rpc, client } = db("activated");
    await expect(
      processNotification(
        provider({ status: "paid", trusted: false }),
        client,
        "tok123",
      ),
    ).resolves.toBe("untrusted");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses a payment without our reference", async () => {
    const { rpc, client } = db("activated");
    await expect(
      processNotification(
        provider({ status: "paid", providerRef: null }),
        client,
        "tok123",
      ),
    ).resolves.toBe("unknown");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses a payment below the pass price", async () => {
    const { rpc, client } = db("activated");
    await expect(
      processNotification(
        provider({ status: "paid", amountFcfa: 1000 }),
        client,
        "tok123",
      ),
    ).resolves.toBe("amount_mismatch");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses a payment recorded for another provider", async () => {
    const { rpc, client } = db("activated", {
      amount_fcfa: 3000,
      provider: "other",
    });
    await expect(
      processNotification(provider({ status: "paid" }), client, "tok123"),
    ).resolves.toBe("untrusted");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("throws on a database error so the provider retries", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValue({ data: null, error: { code: "XX000" } });
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { amount_fcfa: 3000, provider: "moneyfusion" },
      error: null,
    });
    const from = () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) });
    await expect(
      processNotification(
        provider({ status: "paid" }),
        { rpc, from } as never,
        "tok123",
      ),
    ).rejects.toThrow(/activate_payment/);
  });
});

describe("MoneyFusion adapter", () => {
  const ref = "JR0123456789ABCDEF0123";
  const env = {
    MONEYFUSION_API_URL: "https://www.pay.moneyfusion.net/app/abc/pay/",
    NEXT_PUBLIC_APP_URL: "https://jobradar-ci.app",
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  const statusAnswer = (data: Record<string, unknown>) =>
    json({
      statut: true,
      message: "details paiement",
      data: {
        tokenPay: "tok123",
        statut: "paid",
        Montant: 2950,
        frais: 50,
        personal_Info: [{ ref, plan: "Mensuel" }],
        return_url: `https://jobradar-ci.app/profil/abonnement/resultat?ref=${ref}`,
        moyen: "orange",
        ...data,
      },
    });

  it("uses the local phone number", () => {
    expect(localPhone("+2250708123456")).toBe("0708123456");
  });

  it("creates a checkout with the documented fields", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      json({
        statut: true,
        token: "tok123",
        message: "paiement en cours",
        url: "https://payin.moneyfusion.net/payment/tok123/Marchand",
      }),
    );
    const p = createMoneyFusionProvider(env, fetchImpl)!;
    const { redirectUrl } = await p.createCheckout({
      providerRef: ref,
      amountFcfa: 3000,
      planName: "JobRadar Mensuel",
      operator: "orange",
      customerPhone: "+2250708123456",
      customerName: "Awa",
      returnUrl: `https://jobradar-ci.app/profil/abonnement/resultat?ref=${ref}`,
      notifyUrl: "https://jobradar-ci.app/api/payments/webhook?cle=x",
    });
    expect(redirectUrl).toBe(
      "https://payin.moneyfusion.net/payment/tok123/Marchand",
    );
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(env.MONEYFUSION_API_URL);
    expect(JSON.parse(init.body)).toEqual({
      totalPrice: 3000,
      article: [{ "JobRadar Mensuel": 3000 }],
      numeroSend: "0708123456",
      nomclient: "Awa",
      personal_Info: [{ ref, plan: "JobRadar Mensuel" }],
      return_url: `https://jobradar-ci.app/profil/abonnement/resultat?ref=${ref}`,
      webhook_url: "https://jobradar-ci.app/api/payments/webhook?cle=x",
    });
  });

  it("throws when MoneyFusion refuses or points elsewhere", async () => {
    const input = {
      providerRef: ref,
      amountFcfa: 3000,
      planName: "Mensuel",
      operator: "wave" as const,
      customerPhone: "+2250708123456",
      customerName: "Awa",
      returnUrl: "https://jobradar-ci.app/x",
      notifyUrl: "https://jobradar-ci.app/y",
    };
    const refused = createMoneyFusionProvider(
      env,
      vi
        .fn()
        .mockResolvedValue(
          json({ statut: false, message: "IP non autorisée" }),
        ),
    )!;
    await expect(refused.createCheckout(input)).rejects.toThrow(/refused/);
    const elsewhere = createMoneyFusionProvider(
      env,
      vi
        .fn()
        .mockResolvedValue(
          json({ statut: true, token: "t", url: "https://evil.example/pay" }),
        ),
    )!;
    await expect(elsewhere.createCheckout(input)).rejects.toThrow(/host/);
  });

  it("reads the token from a notification, never its status", async () => {
    const p = createMoneyFusionProvider(env, vi.fn())!;
    const req = (body: unknown) =>
      new Request("https://jobradar-ci.app/api/payments/webhook", {
        method: "POST",
        body: JSON.stringify(body),
      });
    await expect(
      p.parseWebhook(
        req({ event: "payin.session.completed", tokenPay: "tok123" }),
      ),
    ).resolves.toEqual({ ok: true, lookup: "tok123", cancelled: false });
    await expect(
      p.parseWebhook(
        req({ event: "payin.session.cancelled", tokenPay: "tok123" }),
      ),
    ).resolves.toEqual({ ok: true, lookup: "tok123", cancelled: true });
    await expect(p.parseWebhook(req({ event: "x" }))).resolves.toEqual({
      ok: false,
    });
  });

  it("verifies a paid transaction with MoneyFusion", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(statusAnswer({}));
    const p = createMoneyFusionProvider(env, fetchImpl)!;
    const v = await p.verify("tok123");
    expect(fetchImpl.mock.calls[0][0]).toBe(
      "https://pay.moneyfusion.net/paiementNotif/tok123",
    );
    expect(v).toMatchObject({
      status: "paid",
      providerRef: ref,
      amountFcfa: 3000,
      trusted: true,
    });
    expect(JSON.stringify(v.check)).not.toContain("0708");
  });

  it("does not trust a payment returning to another site", async () => {
    const p = createMoneyFusionProvider(
      env,
      vi
        .fn()
        .mockResolvedValue(
          statusAnswer({ return_url: `https://other.example/?ref=${ref}` }),
        ),
    )!;
    expect((await p.verify("tok123")).trusted).toBe(false);
  });

  it("maps MoneyFusion statuses", async () => {
    const check = async (statut: string, cancelled = false) => {
      const p = createMoneyFusionProvider(
        env,
        vi.fn().mockResolvedValue(statusAnswer({ statut })),
      )!;
      return (await p.verify("tok123", { cancelled })).status;
    };
    expect(await check("pending")).toBe("pending");
    expect(await check("failure")).toBe("failed");
    expect(await check("no paid")).toBe("pending");
    expect(await check("no paid", true)).toBe("failed");
  });

  it("throws on an unreadable answer so the notification is retried", async () => {
    const p = createMoneyFusionProvider(
      env,
      vi.fn().mockResolvedValue(json({ statut: false })),
    )!;
    await expect(p.verify("tok123")).rejects.toThrow(/unreadable/);
  });
});

describe("operators", () => {
  it("accepts only the four Mobile Money operators", () => {
    expect(["wave", "orange", "mtn", "moov"].every(isOperator)).toBe(true);
    expect(isOperator("paypal")).toBe(false);
  });
});
