import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Application installable (M14)", () => {
  test("manifeste complet, icônes et raccourcis servis", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const href = await page
      .locator('link[rel="manifest"]')
      .getAttribute("href");
    const manifest = await (await request.get(href!)).json();
    expect(manifest.start_url).toBe("/accueil?source=pwa");
    expect(manifest.background_color).toBe("#081D35");
    expect(manifest.shortcuts).toHaveLength(3);
    for (const icon of manifest.icons) {
      const res = await request.get(icon.src);
      expect(res.ok(), icon.src).toBe(true);
      expect(res.headers()["content-type"]).toContain("image/png");
    }
    // Richer Android install sheet: phone and computer screenshots must exist.
    const factors = manifest.screenshots.map(
      (s: { form_factor: string }) => s.form_factor,
    );
    expect(factors).toEqual(expect.arrayContaining(["narrow", "wide"]));
    for (const shot of manifest.screenshots) {
      const res = await request.get(shot.src);
      expect(res.ok(), shot.src).toBe(true);
      expect(res.headers()["content-type"]).toContain("image/jpeg");
    }
  });

  test("iPhone : icône, plein écran et écrans de démarrage déclarés", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const apple = page.locator('link[rel="apple-touch-icon"]');
    await expect(apple).toHaveCount(1);
    expect((await request.get((await apple.getAttribute("href"))!)).ok()).toBe(
      true,
    );
    await expect(
      page.locator('meta[name="apple-mobile-web-app-status-bar-style"]'),
    ).toHaveAttribute("content", "black-translucent");
    await expect(
      page.locator('meta[name="apple-mobile-web-app-title"]'),
    ).toHaveAttribute("content", "JobRadar");
    const startup = page.locator('link[rel="apple-touch-startup-image"]');
    expect(await startup.count()).toBe(11);
    const first = await startup.first().getAttribute("href");
    expect((await request.get(first!)).ok()).toBe(true);
  });

  test("/installer montre la méthode iPhone dans Safari", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    });
    const page = await ctx.newPage();
    await page.goto("/installer");
    await expect(
      page.getByRole("heading", { name: "Sur ton iPhone, avec Safari" }),
    ).toBeVisible();
    await expect(
      page.getByText("Choisis « Sur l’écran d’accueil »"),
    ).toBeVisible();
    await ctx.close();
  });

  test("/installer demande Safari depuis Chrome sur iPhone", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
    });
    const page = await ctx.newPage();
    await page.goto("/installer");
    await expect(page.getByText(/seule l’appli Safari/)).toBeVisible();
    await ctx.close();
  });

  test("dans l’appli installée : aucun bandeau, /installer dit « installé »", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    });
    // Simulates the app opened from the home-screen icon (iOS sets navigator.standalone).
    await ctx.addInitScript(() =>
      Object.defineProperty(navigator, "standalone", { value: true }),
    );
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(
      page.getByRole("complementary", { name: "Installer l’application" }),
    ).toHaveCount(0);
    await page.goto("/installer");
    await expect(page.getByText("JobRadar est installé")).toBeVisible();
    await ctx.close();
  });

  test("le bandeau iPhone mène au guide et reste fermé une semaine", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    });
    const page = await ctx.newPage();
    await page.goto("/");
    const banner = page.getByRole("complementary", {
      name: "Installer l’application",
    });
    await expect(banner).toBeVisible();
    await expect(
      banner.getByRole("link", { name: "Installer" }),
    ).toHaveAttribute("href", "/installer");
    await banner.getByRole("button", { name: "Masquer" }).click();
    await page.reload();
    await expect(banner).toHaveCount(0);
    await ctx.close();
  });
});
