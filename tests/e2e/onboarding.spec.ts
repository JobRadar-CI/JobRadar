import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Onboarding CV", () => {
  for (const path of [
    "/onboarding/cv",
    "/onboarding/analyse",
    "/onboarding/questions",
    "/onboarding/cv-refait",
    "/onboarding/cv-refait/modifier",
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

  test("le PDF du CV n’est jamais servi à un visiteur", async ({ request }) => {
    const response = await request.get("/api/cv/pdf?modele=clair", {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(303);
    // To the login page with a session missing; back to the CV page (no service) in CI.
    expect(response.headers().location).toMatch(
      /\/connexion\?next=|\/onboarding\/cv-refait\?erreur=service/,
    );
  });

  test("le PDF de l’éditeur n’est jamais servi à un visiteur", async ({
    request,
  }) => {
    const response = await request.post("/api/cv/pdf?depuis=editeur", {
      form: { content: "{}", look: "{}" },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(303);
    expect(response.headers().location).toMatch(
      /\/connexion\?next=|\/cv\/editer\?erreur=service/,
    );
  });
});
