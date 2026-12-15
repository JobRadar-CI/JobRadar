import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Authentification", () => {
  for (const path of [
    "/accueil",
    "/offres",
    "/offres/externes",
    "/offres/filtres",
    "/offres/00000000-0000-4000-8000-000000000000",
    "/candidatures",
    "/candidatures/00000000-0000-4000-8000-000000000000/preparer",
    "/profil/abonnement",
    "/profil/abonnement/paiement",
    "/profil/notifications",
    "/profil",
    "/radar",
    "/candidatures/entretien",
    "/admin",
    "/admin/entreprises",
    "/recrutement",
    "/recrutement/entreprise",
    "/recrutement/offres",
    "/recrutement/offres/nouvelle",
    "/recrutement/candidats",
  ]) {
    test(`${path} exige d’être connecté`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(
        new RegExp(`/connexion\\?next=${encodeURIComponent(path)}$`),
      );
      await expect(
        page.getByRole("heading", { name: "Content de te revoir" }),
      ).toBeVisible();
    });
  }

  test("l’inscription exige le consentement et garde la saisie", async ({
    page,
  }) => {
    await page.goto("/inscription");
    await expect(
      page.getByRole("progressbar", { name: "Progression" }),
    ).toBeVisible();
    await page.getByLabel("Ton nom complet").fill("Aya Koné");
    await page.getByLabel("Adresse e-mail").fill("aya@exemple.ci");
    await page.getByRole("button", { name: "Recevoir mon lien" }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Coche la case",
    );
    await expect(page.getByLabel("Ton nom complet")).toHaveValue("Aya Koné");
    await expect(page.getByLabel("Adresse e-mail")).toHaveValue(
      "aya@exemple.ci",
    );
  });

  test("une adresse invalide est signalée sur le champ", async ({ page }) => {
    await page.goto("/connexion");
    await page.getByLabel("Adresse e-mail").fill("pas-un-email");
    await page.getByRole("button", { name: "Recevoir mon lien" }).click();
    await expect(
      page.getByText("Cette adresse e-mail n’est pas valide."),
    ).toBeVisible();
    await expect(page.getByLabel("Adresse e-mail")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("connexion et inscription se renvoient l’une à l’autre", async ({
    page,
  }) => {
    await page.goto("/connexion");
    await page.getByRole("link", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/inscription$/);
    await page.getByRole("link", { name: "Me connecter" }).click();
    await expect(page).toHaveURL(/\/connexion$/);
  });

  test("un lien expiré affiche un message clair", async ({ page }) => {
    await page.goto("/auth/callback?code=faux");
    await expect(page).toHaveURL(/\/connexion\?erreur=lien$/);
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "n’est plus valable",
    );
  });

  test("les écrans d’accès tiennent dans 390 px", async ({ page }) => {
    for (const path of ["/inscription", "/connexion", "/confidentialite"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });

  test("une destination externe est ignorée", async ({ page }) => {
    await page.goto("/auth/callback?next=https://evil.example");
    await expect(page).toHaveURL(/^http:\/\/127\.0\.0\.1:4319\/connexion/);
  });
});
