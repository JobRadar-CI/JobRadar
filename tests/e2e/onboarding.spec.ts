import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Onboarding CV", () => {
  for (const path of [
    "/onboarding/cv",
    "/onboarding/analyse",
    "/onboarding/questions",
    "/onboarding/cv-refait",
  ]) {
    test(`${path} exige d’être connecté`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/connexion\?next=/);
    });
  }

  test("l’envoi de CV refuse un visiteur non connecté", async ({ request }) => {
    const response = await request.post("/api/cv", {
      multipart: {
        file: {
          name: "cv.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.7\n"),
        },
      },
    });
    // 401 without a session; 503 when Supabase is not configured (CI).
    expect([401, 503]).toContain(response.status());
    expect((await response.json()).error).toBeTruthy();
  });
});
