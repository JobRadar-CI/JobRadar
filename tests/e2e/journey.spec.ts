import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 780 } });

test("un visiteur va de l’accueil à l’inscription puis lit la confidentialité", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Commencer gratuitement" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/inscription$/);
  await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
  await page.getByRole("link", { name: "Confidentialité" }).click();
  await expect(page).toHaveURL(/\/confidentialite$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
