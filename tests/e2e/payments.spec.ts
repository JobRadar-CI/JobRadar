import { expect, test } from "@playwright/test";

test.describe("paiement", () => {
  test("le webhook refuse une notification non signée", async ({ request }) => {
    const response = await request.post("/api/payments/webhook", {
      data: { ref: "JR0123456789ABCDEF0123" },
      headers: { "x-jobradar-signature": "0".repeat(64) },
    });
    // 401 with a configured webhook, 503 where no payment service is set (CI).
    expect([401, 503]).toContain(response.status());
  });
});
