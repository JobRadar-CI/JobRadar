import { expect, test } from "@playwright/test";

test.describe("page d’accueil publique à 390 px (LANDING_PAGE)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("affiche l’accroche, l’action principale et aucune démo", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = page.locator("#accueil");
    await expect(hero.getByText("Détectez votre avenir.")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Fini la recherche d’emploi en solo/,
      }),
    ).toBeVisible();
    await expect(
      hero.getByRole("link", { name: "Commencer gratuitement" }),
    ).toHaveAttribute("href", "/inscription");
    await expect(page.getByRole("link", { name: "Connexion" })).toBeVisible();
    await expect(page.getByRole("link", { name: "S’inscrire" })).toBeVisible();
    // No sample conversation or CV is shown (removed on 23/12/2026).
    await expect(page.getByText("Environ 150, sur 3 entrepôts")).toHaveCount(0);
    await expect(page.getByText(/démo/i)).toHaveCount(0);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("les cibles tactiles font au moins 44 px", async ({ page }) => {
    await page.goto("/");
    const targets = [
      page
        .locator("#accueil")
        .getByRole("link", { name: "Commencer gratuitement" }),
      page.getByRole("link", { name: "Connexion" }),
      page.getByRole("link", { name: "S’inscrire" }),
      page.getByRole("link", { name: "Publier une offre" }),
      page.locator("#faq summary").first(),
    ];
    for (const target of targets) {
      const box = await target.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("les sections ont leurs ancres", async ({ page }) => {
    await page.goto("/");
    for (const id of [
      "accueil",
      "comment-ca-marche",
      "tarifs",
      "recruteurs",
      "faq",
    ]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
    await page.goto("/#faq");
    await expect(
      page.getByRole("heading", { name: "Questions fréquentes" }),
    ).toBeInViewport();
  });

  test("la FAQ s’ouvre au clavier", async ({ page }) => {
    await page.goto("/");
    const second = page.locator("#faq details").nth(1);
    await expect(second).not.toHaveAttribute("open");
    await second.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(second).toHaveAttribute("open");
    await expect(page.locator("#faq details").first()).toHaveAttribute("open");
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
    const duration = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("div"));
      probe.className = "animate-page-in";
      return getComputedStyle(probe).animationDuration;
    });
    expect(parseFloat(duration)).toBeLessThan(0.01);
    await context.close();
  });
});
