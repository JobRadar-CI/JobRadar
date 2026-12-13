import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import manifest from "@/app/manifest";

test("le manifeste rend JobRadar installable (§14)", () => {
  const m = manifest();
  expect(m.name).toBe("JobRadar");
  expect(m.display).toBe("standalone");
  expect(m.theme_color).toBe("#081D35");
  expect(m.background_color).toBe("#F5F7FA");
  const icons = m.icons ?? [];
  expect(icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(["192x192", "512x512"]),
  );
  expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    expect(existsSync(join("public", icon.src))).toBe(true);
  }
});
