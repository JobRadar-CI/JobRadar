import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * M12 · Automatic accessibility check (axe, WCAG 2.1 A and AA) on every page a visitor
 * can open, on a phone and on a computer. Serious and critical violations fail.
 * Signed-in screens are covered by the same components and by M13 on production.
 */
const ROUTES = [
  "/",
  "/connexion",
  "/inscription",
  "/aide",
  "/arnaques",
  "/contact",
  "/a-propos",
  "/mentions-legales",
  "/confidentialite",
  "/cgu",
  "/installer",
  "/recruteurs",
];

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test.describe(`Accessibilité ${viewport.width} px`, () => {
    test.use({ viewport, reducedMotion: "reduce" });
    for (const route of ROUTES) {
      test(`${route} sans violation sérieuse`, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        const serious = violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map(
            (v) =>
              `${v.id} (${v.impact}): ${v.nodes
                .slice(0, 3)
                .map((n) => n.target.join(" "))
                .join(", ")}`,
          );
        expect(serious, serious.join("\n")).toEqual([]);
      });
    }
  });
}
