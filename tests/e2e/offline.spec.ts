import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("hors ligne et notifications", () => {
  test("la page hors ligne s’ouvre sans compte et explique quoi faire", async ({
    page,
  }) => {
    await page.goto("/hors-ligne");
    await expect(page.getByText("Mode hors ligne")).toBeVisible();
    await expect(
      page.getByText("Rien n’est encore gardé sur ce téléphone", {
        exact: false,
      }),
    ).toBeVisible();
  });

  test("la copie hors ligne n’est donnée qu’aux personnes connectées", async ({
    request,
  }) => {
    const response = await request.get("/api/offline");
    expect([401, 503]).toContain(response.status());
  });

  test("l’envoi des notifications exige le secret des tâches planifiées", async ({
    request,
  }) => {
    const response = await request.post("/api/cron/notifications");
    expect(response.status()).toBe(401);
  });

  test("le service worker est servi sans cache", async ({ request }) => {
    const response = await request.get("/sw.js");
    expect(response.ok()).toBe(true);
    expect(response.headers()["cache-control"]).toContain("no-cache");
    expect(await response.text()).toContain("notificationclick");
  });
});
