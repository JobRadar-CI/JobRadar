import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Espace recruteurs (M4)", () => {
  test("la page publique présente l’offre et mène à l’inscription", async ({
    page,
  }) => {
    await page.goto("/recruteurs");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Recrutez les bons profils/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Comment ça marche" }),
    ).toBeVisible();
    await page.getByText("Combien ça coûte ?").click();
    await expect(
      page.getByText(
        /Créer ton compte et présenter ton entreprise est gratuit/,
      ),
    ).toBeVisible();
    await page.getByRole("link", { name: "Publier une offre" }).first().click();
    await expect(page).toHaveURL(/\/recruteurs\/inscription$/);
    await expect(
      page.getByRole("heading", { name: "Crée ton compte" }),
    ).toBeVisible();
    // No CV consent and no candidate stepper for recruiters.
    await expect(
      page.getByText(
        /J’accepte les conditions d’utilisation de l’espace recruteur/,
      ),
    ).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
  });

  test("l’inscription recruteur exige d’accepter les conditions", async ({
    page,
  }) => {
    await page.goto("/recruteurs/inscription");
    await page.getByLabel("Ton nom complet").fill("Bintou Traoré");
    await page.getByLabel("Adresse e-mail").fill("rh@exemple.ci");
    await page.getByRole("button", { name: "Recevoir mon lien" }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Coche la case pour accepter les conditions",
    );
  });

  test("une page entreprise inconnue renvoie une 404", async ({ page }) => {
    const response = await page.goto("/entreprises/entreprise-inconnue");
    expect(response?.status()).toBe(404);
  });

  test("un lien d’invitation mal formé renvoie une 404", async ({ page }) => {
    const response = await page.goto("/recruteurs/invitation/pas-un-jeton");
    expect(response?.status()).toBe(404);
  });
});
