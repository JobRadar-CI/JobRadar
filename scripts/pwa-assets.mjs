// Generates the installable-app images from the JobRadar mark (M14):
//   public/icons/icon-<size>.png            any-purpose icons, 48 to 512 px
//   public/icons/icon-maskable-<size>.png   full-bleed, mark inside the 80 % safe zone
//   public/icons/icon-monochrome-512.png    white mark on transparent (Android 13 themed icons)
//   app/apple-icon.png                      180 px, no transparency (iPhone home screen)
//   public/splash/apple-splash-<w>x<h>.png  iPhone launch images (navy, logo, slogan)
//   public/screenshots/*.jpg                install-sheet screenshots (with --screens <baseUrl>)
//
// Usage: node scripts/pwa-assets.mjs [--screens http://localhost:3000]
// Uses the Playwright browser (set JOBRADAR_CHROMIUM to a Chromium/Edge path if needed).
// The images are committed: this script runs only when the logo changes.
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = process.cwd();
const out = (...p) => path.join(root, "public", ...p);
const NAVY = "#081D35";
const MINT = "#27D9A0";

// The mark of public/brand/jobradar-mark-dark.svg without its rounded tile, so it can be
// placed on any background and in any colour.
const mark = (stroke, dot) => `
<g fill="none" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round">
  <circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="13.5" opacity="0.85"/>
  <circle cx="32" cy="32" r="6" opacity="0.7"/><path d="M32 32 L47 17"/>
</g><circle cx="41" cy="23" r="3.6" fill="${dot}"/>`;

/** An SVG icon: background shape + mark scaled to `scale` of the canvas. */
function iconSvg({
  background,
  radius,
  scale,
  stroke = MINT,
  dot = "#FFFFFF",
}) {
  const offset = (64 - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
  ${background ? `<rect width="64" height="64" rx="${radius}" fill="${background}"/>` : ""}
  <g transform="translate(${offset} ${offset}) scale(${scale})">${mark(stroke, dot)}</g></svg>`;
}

const ICON_SIZES = [48, 72, 96, 128, 144, 192, 256, 384, 512];
const MASKABLE_SIZES = [192, 512];

// iPhone launch images (portrait): CSS size and device pixel ratio.
export const SPLASH = [
  [440, 956, 3], // 16 Pro Max
  [402, 874, 3], // 16 Pro
  [430, 932, 3], // 14 Pro Max, 15/16 Plus
  [393, 852, 3], // 14 Pro, 15, 16
  [428, 926, 3], // 12-14 Pro Max / Plus
  [390, 844, 3], // 12, 13, 14
  [375, 812, 3], // X, XS, 11 Pro, 12/13 mini
  [414, 896, 3], // XS Max, 11 Pro Max
  [414, 896, 2], // XR, 11
  [414, 736, 3], // 8 Plus
  [375, 667, 2], // SE 2/3, 8
];

async function fontFace(family, file, weight) {
  const data = await readFile(
    path.join(root, "node_modules", "@fontsource", family, "files", file),
  );
  return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${data.toString("base64")}) format("woff2")}`;
}

async function main() {
  const screensIndex = process.argv.indexOf("--screens");
  const screensBase =
    screensIndex > -1 ? process.argv[screensIndex + 1] : undefined;
  const browser = await chromium.launch({
    executablePath: process.env.JOBRADAR_CHROMIUM || undefined,
  });
  const page = await browser.newPage();
  await mkdir(out("icons"), { recursive: true });
  await mkdir(out("splash"), { recursive: true });

  const shoot = async (svg, size, file, transparent = false) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg}</body></html>`,
    );
    await page.screenshot({ path: file, omitBackground: transparent });
  };

  for (const size of ICON_SIZES)
    await shoot(
      iconSvg({ background: NAVY, radius: 14, scale: 0.86 }),
      size,
      out("icons", `icon-${size}.png`),
      true,
    );
  // Maskable: full bleed; the mark stays within the 80 % safe circle.
  for (const size of MASKABLE_SIZES)
    await shoot(
      iconSvg({ background: NAVY, radius: 0, scale: 0.62 }),
      size,
      out("icons", `icon-maskable-${size}.png`),
    );
  await shoot(
    iconSvg({
      background: null,
      radius: 0,
      scale: 0.62,
      stroke: "#FFFFFF",
      dot: "#FFFFFF",
    }),
    512,
    out("icons", "icon-monochrome-512.png"),
    true,
  );
  // iOS adds its own rounded corners and shows transparency as black: full square.
  await shoot(
    iconSvg({ background: NAVY, radius: 0, scale: 0.74 }),
    180,
    path.join(root, "app", "apple-icon.png"),
  );

  const fonts =
    (await fontFace("poppins", "poppins-latin-800-normal.woff2", 800)) +
    (await fontFace("inter", "inter-latin-600-normal.woff2", 600));
  for (const [w, h, dpr] of SPLASH) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: dpr,
    });
    const p = await ctx.newPage();
    await p.setContent(`<html><head><style>${fonts}
      body{margin:0;height:100vh;background:${NAVY};display:flex;flex-direction:column;
        align-items:center;justify-content:center;gap:18px}
      .name{font:800 40px poppins;color:#fff;letter-spacing:-.5px}
      .name span{color:${MINT}}
      .tag{font:600 13px inter;color:${MINT};letter-spacing:2.5px;text-transform:uppercase}
      </style></head><body>
      <div style="width:112px;height:112px">${iconSvg({ background: null, radius: 0, scale: 1 })}</div>
      <div class="name">Job<span>Radar</span></div>
      <div class="tag">Détectez votre avenir.</div></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: out("splash", `apple-splash-${w * dpr}x${h * dpr}.png`),
    });
    await ctx.close();
  }

  if (screensBase) await screenshots(browser, screensBase);
  await browser.close();
  console.log("PWA images written to public/icons, public/splash");
}

/** Install-sheet screenshots of the demo account (narrow = phone, wide = computer). */
async function screenshots(browser, base) {
  await mkdir(out("screenshots"), { recursive: true });
  const shots = [
    ["narrow", 390, 844, "/accueil", "accueil-mobile"],
    ["narrow", 390, 844, "/profil/cv", "mon-cv-mobile"],
    ["wide", 1440, 900, "/offres", "offres-ordinateur"],
  ];
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await page
    .getByRole("button", { name: /Visiter en démo/ })
    .first()
    .click();
  await page.waitForURL(/\/accueil/, { timeout: 60000 });
  for (const [, w, h, route, name] of shots) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(base + route);
    // The « Mode démo » notice is for visitors, not for the install sheet.
    await page.addStyleTag({
      content: '[role="note"].bg-warn-50{display:none}',
    });
    await page.waitForTimeout(1500); // score rings and counters finish
    await page.screenshot({
      path: out("screenshots", `${name}.jpg`),
      type: "jpeg",
      quality: 78,
    });
  }
  await ctx.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
