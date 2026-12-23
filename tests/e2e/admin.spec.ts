import { expect, test } from "@playwright/test";

test.describe("Back-office (M10)", () => {
  for (const path of [
    "/admin",
    "/admin/equipe",
    "/admin/parametres",
    "/admin/temoignages",
    "/admin/messages",
    "/admin/paiements",
    "/admin/paiements/export",
    "/admin/utilisateurs/export",
    "/admin/formules",
    "/admin/modeles-cv",
    "/admin/systeme",
    "/admin/liste-attente",
    "/admin/liste-attente/export",
    "/admin/annonces",
    "/admin/notifications",
    "/admin/conformite",
  ])
    test(`${path} renvoie vers la connexion administrateur sans session`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin-connexion/);
      await expect(page.getByText("Back-office")).toHaveCount(0);
    });

  test("la double vérification répond 404 sans session", async ({ page }) => {
    const res = await page.goto("/admin-verification");
    expect(res?.status()).toBe(404);
  });

  test("la connexion administrateur demande e-mail et mot de passe", async ({
    page,
  }) => {
    await page.goto("/admin-connexion");
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    await expect(page.getByLabel("Mot de passe")).toBeVisible();
  });

  test("la page « compte suspendu » propose le contact", async ({ page }) => {
    await page.goto("/compte-suspendu");
    await expect(
      page.getByRole("heading", { level: 1, name: "Ton compte est suspendu" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Écris-nous" }),
    ).toHaveAttribute("href", "/contact?sujet=compte");
  });
});
