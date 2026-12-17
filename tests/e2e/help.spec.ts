import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Aide, contact et confiance (M11)", () => {
  test("l’aide se lit par thème et se filtre par recherche", async ({
    page,
  }) => {
    await page.goto("/aide");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Comment pouvons-nous t’aider ?",
      }),
    ).toBeVisible();
    for (const name of [
      "Mon compte",
      "Mon CV",
      "Les offres",
      "Paiement et pass",
    ])
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();

    await page.getByLabel("Chercher dans l’aide").fill("mobile money");
    await expect(
      page.locator("summary", { hasText: "Comment je paie un pass" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Mon CV" }),
    ).toHaveCount(0);

    await page.getByLabel("Chercher dans l’aide").fill("zzzz");
    await expect(page.getByText("Aucune réponse pour « zzzz »")).toBeVisible();
  });

  test("le guide anti-arnaque mène au contact avec le bon sujet", async ({
    page,
  }) => {
    await page.goto("/arnaques");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Reconnaître une fausse offre d’emploi",
      }),
    ).toBeVisible();
    await expect(page.getByText("On te demande de l’argent")).toBeVisible();
    await page.getByRole("link", { name: "Signaler une offre" }).click();
    await expect(page).toHaveURL(/\/contact\?sujet=arnaque$/);
    await expect(page.getByLabel("Sujet")).toHaveValue("arnaque");
  });

  test("le formulaire de contact vérifie les champs", async ({ page }) => {
    await page.goto("/contact");
    await expect(
      page.getByRole("heading", { level: 1, name: "Écris-nous" }),
    ).toBeVisible();
    await page.getByLabel("Ton nom").fill("Aya");
    await page.getByLabel("Ton e-mail ou ton numéro").fill("pas-un-contact");
    await page.getByLabel("Ton message").fill("Bonjour, j’ai une question.");
    await page.getByRole("button", { name: "Envoyer mon message" }).click();
    await expect(
      page.getByText(
        "Indique une adresse e-mail ou un numéro de téléphone valide.",
      ),
    ).toBeVisible();
    const send = page.getByRole("button", { name: "Envoyer mon message" });
    const box = await send.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });

  test("à propos et mentions légales sont accessibles depuis le pied de page", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await footer.getByRole("link", { name: "À propos" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "À propos de JobRadar" }),
    ).toBeVisible();
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Mentions légales" })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Mentions légales" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Hébergement" }),
    ).toBeVisible();
  });

  test("une offre publique inconnue répond 404", async ({ page }) => {
    const res = await page.goto(
      "/emplois/00000000-0000-4000-8000-000000000000",
    );
    expect(res?.status()).toBe(404);
  });

  test("le plan du site liste les pages publiques", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    const xml = await res.text();
    for (const path of ["/aide", "/arnaques", "/contact", "/mentions-legales"])
      expect(xml).toContain(path);
  });
});
