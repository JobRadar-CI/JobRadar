import { expect, test } from "vitest";
import { nextTheme, parseTheme } from "@/lib/ui/theme";

test("the appearance is automatic until chosen", () => {
  expect(parseTheme(null)).toBe("auto");
  expect(parseTheme("sombre")).toBe("sombre");
  expect(parseTheme("<script>")).toBe("auto");
  expect([nextTheme("clair"), nextTheme("sombre"), nextTheme("auto")]).toEqual([
    "sombre",
    "auto",
    "clair",
  ]);
});
