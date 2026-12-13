import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test.describe("Pages légales et sécurité", () => {
  test("la page confidentialité liste les traitements et les droits", async ({
    page,
  }) => {
    await page.goto("/confidentialite");
    await expect(
      page.getByRole("heading", { level: 1, name: "Tes données, en clair" }),
    ).toBeVisible();
    for (const name of [
      "Les données utilisées",
      "Qui y a accès",
      "Tes droits",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByText("Supabase (base de données")).toBeVisible();
    await page
      .getByRole("article")
      .getByRole("link", { name: "conditions d’utilisation" })
      .click();
    await expect(page).toHaveURL(/\/cgu$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Les règles du jeu" }),
    ).toBeVisible();
    await expect(page.getByText("aucun prélèvement automatique")).toBeVisible();
  });

  test("le pied de page mène aux pages légales", async ({ page }) => {
    await page.goto("/");
    const legal = page.getByRole("navigation", {
      name: "Informations légales",
    });
    await expect(
      legal.getByRole("link", { name: "Confidentialité" }),
    ).toHaveAttribute("href", "/confidentialite");
    await expect(
      legal.getByRole("link", { name: "Conditions d’utilisation" }),
    ).toHaveAttribute("href", "/cgu");
  });

  test("les en-têtes de sécurité sont envoyés", async ({ request }) => {
    const res = await request.get("/");
    const headers = res.headers();
    expect(headers["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("une page inconnue affiche un message clair", async ({ page }) => {
    const res = await page.goto("/cette-page-nexiste-pas");
    expect(res?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page introuvable" }),
    ).toBeVisible();
  });

  test("l’export des données exige d’être connecté", async ({ request }) => {
    const res = await request.get("/api/account/export");
    expect(res.status()).toBe(401);
  });
});
