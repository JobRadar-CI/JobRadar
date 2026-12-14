import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Espace Mon CV", () => {
  for (const path of [
    "/profil/cv",
    "/profil/cv/modeles",
    "/profil/cv/partage",
    "/cv/editer",
  ]) {
    test(`${path} exige d’être connecté`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/connexion\?next=/);
    });
  }

  test("un lien de partage inconnu affiche « Lien expiré »", async ({
    page,
  }) => {
    await page.goto("/cv/inconnu0123456789abcdefghijklmnopqrstuvwxyz");
    await expect(
      page.getByRole("heading", { level: 1, name: "Lien expiré" }),
    ).toBeVisible();
    // Shared CVs are never indexed.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("le PDF d’un lien inconnu n’est jamais servi", async ({ request }) => {
    const response = await request.get(
      "/cv/inconnu0123456789abcdefghijklmnopqrstuvwxyz/pdf",
      { maxRedirects: 0 },
    );
    expect(response.status()).not.toBe(200);
  });

  test("le fichier d’origine n’est jamais servi à un visiteur", async ({
    request,
  }) => {
    const response = await request.get(
      "/api/cv/original?id=00000000-0000-4000-8000-000000000000",
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(303);
  });
});
