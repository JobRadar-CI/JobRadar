import { expect, test } from "@playwright/test";

test.describe("accueil public à 390 px (maquette 1)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("affiche l’accroche et les deux actions", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Détectez votre avenir.")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Fini la recherche d’emploi en solo/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Commencer gratuitement" }),
    ).toHaveAttribute("href", "/inscription");
    await expect(page.getByRole("link", { name: "Je recrute" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Connexion" })).toBeVisible();
    await expect(page.getByRole("link", { name: "S’inscrire" })).toBeVisible();
    await expect(page.getByText("Environ 150, sur 3 entrepôts")).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("les cibles tactiles font au moins 44 px", async ({ page }) => {
    await page.goto("/");
    for (const name of [
      "Commencer gratuitement",
      "Je recrute",
      "Connexion",
      "S’inscrire",
    ]) {
      const box = await page.getByRole("link", { name }).boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("expose un manifeste installable", async ({ page, request }) => {
    await page.goto("/");
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    expect(href).toBeTruthy();
    const response = await request.get(href!);
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest.display).toBe("standalone");
  });

  test("respecte la réduction des animations", async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto("/");
    const duration = await page
      .getByText("Environ 150, sur 3 entrepôts")
      .evaluate((el) => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
    await context.close();
  });
});

test("la barre d’onglets mène aux quatre espaces", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/accueil");
  const nav = page.getByRole("navigation", { name: "Navigation principale" });
  for (const name of ["Accueil", "Offres", "Candidatures", "Profil"]) {
    await expect(nav.getByRole("link", { name })).toBeVisible();
  }
  await nav.getByRole("link", { name: "Offres" }).click();
  await expect(page).toHaveURL(/\/offres$/);
  await expect(nav.getByRole("link", { name: "Offres" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("link", { name: "Demander à Radar" }),
  ).toBeVisible();
});
