import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import manifest from "@/app/manifest";
import { SPLASH_SCREENS, splashPath } from "@/lib/pwa/install";

/** Width and height of a PNG, read from its header. */
function pngSize(file: string) {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

test("le manifeste rend JobRadar installable comme une vraie appli (M14)", () => {
  const m = manifest();
  expect(m).toMatchObject({
    id: "/",
    name: "JobRadar",
    short_name: "JobRadar",
    start_url: "/accueil?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: "#081D35",
    background_color: "#081D35",
    lang: "fr-CI",
  });
  expect(m.display_override).toEqual(["standalone", "minimal-ui"]);
  expect(m.shortcuts?.map((s) => s.name)).toEqual([
    "Mes offres",
    "Mes candidatures",
    "Demander à Radar",
  ]);
});

test("chaque icône existe à la taille annoncée", () => {
  const icons = manifest().icons ?? [];
  for (const size of [48, 72, 96, 128, 144, 192, 256, 384, 512])
    expect(icons.some((i) => i.sizes === `${size}x${size}`)).toBe(true);
  expect(icons.filter((i) => i.purpose === "maskable")).toHaveLength(2);
  expect(icons.some((i) => i.purpose === "monochrome")).toBe(true);
  for (const icon of icons) {
    const file = join("public", icon.src);
    expect(existsSync(file), icon.src).toBe(true);
    const { width, height } = pngSize(file);
    expect(`${width}x${height}`).toBe(icon.sizes);
  }
});

test("l’icône iPhone fait 180 px, sans transparence", () => {
  const file = join("app", "apple-icon.png");
  expect(pngSize(file)).toEqual({ width: 180, height: 180 });
  // PNG colour type 2 = RGB without alpha: iOS would show transparency as black.
  expect(readFileSync(file)[25]).toBe(2);
});

test("chaque écran de démarrage iPhone existe à la bonne taille", () => {
  for (const screen of SPLASH_SCREENS) {
    const [w, h, dpr] = screen;
    const file = join("public", splashPath(screen));
    expect(existsSync(file), file).toBe(true);
    expect(pngSize(file)).toEqual({ width: w * dpr, height: h * dpr });
  }
});

test("les captures de la fenêtre d’installation existent", () => {
  for (const shot of manifest().screenshots ?? [])
    expect(existsSync(join("public", shot.src)), shot.src).toBe(true);
});
