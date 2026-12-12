import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`le catalogue reste utilisable à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/demo");
    await expect(
      page.getByRole("heading", { name: "Offres d’emploi", exact: true }),
    ).toBeVisible();
    await page.getByRole("textbox", { name: "Ville ou lieu" }).fill("Bouaké");
    await page.getByRole("button", { name: "Rechercher" }).click();
    await expect(page.getByRole("heading", { name: "2 offres" })).toBeVisible();
  });
}
