import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 780 } });

test("la carte d’offre montre le score, les motifs et un salaire seulement s’il existe", async ({
  page,
}) => {
  await page.goto("/kit");
  const cards = page
    .locator("li")
    .filter({ has: page.getByRole("heading", { level: 3 }) });
  const first = cards.filter({ hasText: "Comptable confirmé" });
  await expect(
    first.getByRole("img", { name: "Score 88 sur 100" }),
  ).toBeVisible();
  await expect(first.getByText("Candidat précoce")).toBeVisible();
  await expect(first.getByText("Compétence Sage trouvée")).toBeVisible();
  await expect(first.getByText("400 000 – 550 000 FCFA")).toBeVisible();

  const second = cards.filter({ hasText: "Magasinier" });
  await expect(second.getByText("Candidat précoce")).toHaveCount(0);
  await expect(second.getByText(/FCFA|Salaire non précisé/)).toHaveCount(0);

  // Nothing overflows on a small phone.
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});
