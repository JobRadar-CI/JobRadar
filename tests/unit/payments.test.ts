import { describe, expect, it, vi } from "vitest";
import { paymentProvider } from "@/lib/payments";
import { passEnd, planSummary } from "@/lib/payments/billing";
import { sign, verifySignature, webhookSecret } from "@/lib/payments/signature";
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
  it("uses the demo provider outside production", () => {
    expect(paymentProvider({})?.name).toBe("demo");
    expect(paymentProvider({ VERCEL_ENV: "preview" })?.name).toBe("demo");
  });

  it("never offers the test checkout in production", () => {
    expect(paymentProvider({ VERCEL_ENV: "production" })).toBeNull();
    expect(
      paymentProvider({ VERCEL_ENV: "production", PAYMENT_PROVIDER: "demo" }),
    ).toBeNull();
  });

  it("ignores an unknown provider", () => {
    expect(paymentProvider({ PAYMENT_PROVIDER: "cinetpay" })).toBeNull();
  });
});

describe("webhook processing", () => {
  const ref = "JR0123456789ABCDEF0123";
  const db = (result: string) => {
    const rpc = vi.fn().mockResolvedValue({ data: result, error: null });
    return { rpc, client: { rpc } as never };
  };

  it("activates only after the provider confirms the payment", async () => {
    const { rpc, client } = db("activated");
    const verify = vi
      .fn()
      .mockResolvedValue({ status: "paid", check: { demo: "paid" } });
    await expect(processNotification({ verify }, client, ref)).resolves.toBe(
      "activated",
    );
    expect(verify).toHaveBeenCalledWith(ref);
    expect(rpc).toHaveBeenCalledWith("activate_payment", {
      p_provider_ref: ref,
      p_check: { demo: "paid" },
    });
  });

  it("is idempotent: a repeated notification reports 'already'", async () => {
    const { client } = db("already");
    const verify = vi.fn().mockResolvedValue({ status: "paid", check: {} });
    await expect(processNotification({ verify }, client, ref)).resolves.toBe(
      "already",
    );
  });

  it("records a refused payment without activating anything", async () => {
    const { rpc, client } = db("failed");
    const verify = vi.fn().mockResolvedValue({ status: "failed", check: {} });
    await expect(processNotification({ verify }, client, ref)).resolves.toBe(
      "failed",
    );
    expect(rpc).toHaveBeenCalledWith("fail_payment", expect.anything());
  });

  it("does nothing while the provider has no answer", async () => {
    const { rpc, client } = db("activated");
    const verify = vi.fn().mockResolvedValue({ status: "pending", check: {} });
    await expect(processNotification({ verify }, client, ref)).resolves.toBe(
      "pending",
    );
    expect(rpc).not.toHaveBeenCalled();
  });

  it("throws on a database error so the provider retries", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValue({ data: null, error: { code: "XX000" } });
    const verify = vi.fn().mockResolvedValue({ status: "paid", check: {} });
    await expect(
      processNotification({ verify }, { rpc } as never, ref),
    ).rejects.toThrow(/activate_payment/);
  });
});

describe("plans display", () => {
  it("describes each plan from its limits", () => {
    expect(
      planSummary({
        code: "free",
        name: "Gratuit",
        amountFcfa: 0,
        durationDays: null,
        limits: { matches_per_week: 10, cover_letters_per_month: 3 },
      }),
    ).toBe("10 offres / semaine · 3 lettres / mois");
    expect(
      planSummary({
        code: "week",
        name: "Pass 7 jours",
        amountFcfa: 1000,
        durationDays: 7,
        limits: {},
      }),
    ).toBe("Tout illimité pendant une semaine");
    expect(
      planSummary({
        code: "month",
        name: "Pass Mensuel",
        amountFcfa: 3000,
        durationDays: 30,
        limits: {},
      }),
    ).toMatch(/^Illimité 30 jours/);
  });

  it("accepts only the four Mobile Money operators", () => {
    expect(["wave", "orange", "mtn", "moov"].every(isOperator)).toBe(true);
    expect(isOperator("paypal")).toBe(false);
  });
});
