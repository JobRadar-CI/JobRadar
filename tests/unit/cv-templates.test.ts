import { readFileSync } from "node:fs";
import { describe, expect, it, test } from "vitest";
import { analyzeCv } from "@/lib/cv/analyze";
import { renderCvPdfWithInfo } from "@/lib/cv/pdf/render";
import { parseCvText } from "@/lib/cv/parse-text";
import { readCvText } from "@/lib/cv/read-file";
import { rewriteCv } from "@/lib/cv/rewrite";
import { allowedTemplate, fallbackCatalog } from "@/lib/cv/templates/catalog";
import {
  layoutInput,
  lookParam,
  parseLookParam,
} from "@/lib/cv/templates/input";
import { cvPlainText } from "@/lib/cv/templates/layout";
import {
  CV_TEMPLATES,
  FILTERS,
  getTemplate,
  templateOrder,
  TEMPLATES,
} from "@/lib/cv/templates/manifest";
import { orderSections, SECTION_IDS } from "@/lib/cv/templates/sections";
import {
  contrast,
  isReadable,
  PALETTE,
  readableColor,
  resolveStyle,
} from "@/lib/cv/templates/style";

const text = readFileSync("tests/fixtures/cv-aya.txt", "utf8");
const original = parseCvText(text);
const analysis = analyzeCv({
  profile: original,
  text,
  pages: 1,
  source: "pdf",
  now: "2026-12",
});
const { profile } = rewriteCv({
  original,
  analysis,
  answers: { "metric-1": "100 à 200", "target-role": "Responsable logistique" },
  now: "2026-12",
});

describe("template catalog", () => {
  test("20 templates with unique slugs", () => {
    expect(TEMPLATES).toHaveLength(20);
    expect(new Set(CV_TEMPLATES).size).toBe(20);
  });

  test("the 6 free templates of the spec (fallback when the table is unreadable)", () => {
    const free = fallbackCatalog()
      .filter((t) => t.tier === "free")
      .map((t) => t.slug);
    expect(free.sort()).toEqual([
      "abidjan",
      "clair",
      "compact",
      "ivoire",
      "moderne",
      "premier-emploi",
    ]);
  });

  test("a locked template falls back to Clair for a free plan, not for a pass", () => {
    const catalog = fallbackCatalog();
    expect(allowedTemplate(catalog, "prestige", "free")).toBe("clair");
    expect(allowedTemplate(catalog, "prestige", "week")).toBe("prestige");
    expect(allowedTemplate(catalog, "abidjan", "free")).toBe("abidjan");
    expect(allowedTemplate(catalog, "inconnu", "month")).toBe("clair");
  });

  test("first-job template puts education before experience", () => {
    const order = templateOrder(getTemplate("premier-emploi"));
    expect(order.indexOf("formation")).toBeLessThan(
      order.indexOf("experience"),
    );
    const clair = templateOrder(getTemplate("clair"));
    expect(clair.indexOf("experience")).toBeLessThan(
      clair.indexOf("formation"),
    );
  });

  test("filters", () => {
    expect(TEMPLATES.filter(FILTERS.photo.test).every((t) => t.photo)).toBe(
      true,
    );
    expect(TEMPLATES.filter(FILTERS.creatif.test).map((t) => t.slug)).toEqual(
      expect.arrayContaining(["creatif", "manguier"]),
    );
  });
});

describe("style", () => {
  test("every palette colour and template colour reads on white (AA)", () => {
    for (const p of PALETTE) expect(isReadable(p.hex), p.label).toBe(true);
    for (const t of TEMPLATES)
      expect(isReadable(t.defaultStyle.color!), t.slug).toBe(true);
  });

  test("a light free colour is darkened until it passes AA", () => {
    const fixed = readableColor("#FFE066");
    expect(contrast(fixed, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(readableColor("#081D35")).toBe("#081D35");
  });

  test("the photo only shows on templates that allow it", () => {
    expect(resolveStyle({}, { photo: true }, false).photo).toBe(false);
    expect(resolveStyle({}, { photo: true }, true).photo).toBe(true);
  });

  test("the look survives a download link", () => {
    const look = {
      template: "lagune",
      style: { color: "#0E7490", size: "s" as const },
      sectionOrder: ["formation" as const],
      hiddenSections: ["langues" as const],
    };
    expect(parseLookParam(decodeURIComponent(lookParam(look)))).toEqual(look);
    expect(parseLookParam("{not json")).toBeNull();
    expect(
      parseLookParam(JSON.stringify({ style: { color: "red" } })),
    ).toBeNull();
  });
});

describe("sections", () => {
  test("user order first, then the rest, hidden ones removed", () => {
    const order = orderSections(
      SECTION_IDS,
      ["langues", "profil", "inconnue"],
      ["experience"],
    );
    expect(order.slice(0, 2)).toEqual(["langues", "profil"]);
    expect(order).not.toContain("experience");
    expect(order).toHaveLength(SECTION_IDS.length - 1);
  });

  test("plain text follows the visible sections only", () => {
    const txt = cvPlainText(profile, ["profil", "formation"]);
    expect(txt).toContain("Aya Koné");
    expect(txt).toContain("FORMATION");
    expect(txt).not.toContain("EXPÉRIENCE");
  });
});

describe("PDF with styles", () => {
  it("changing the style never changes the content", async () => {
    const read = async (style: object) =>
      (
        await readCvText(
          "pdf",
          new Uint8Array(
            (await renderCvPdfWithInfo(profile, { template: "clair", style }))
              .pdf,
          ),
        )
      ).text.replace(/\s+/g, "");
    const a = await read({});
    const b = await read({
      color: "#9F1239",
      font: "elegante",
      size: "l",
      spacing: "aere",
    });
    expect(b).toBe(a);
  }, 30_000);

  it("sidebar templates are read main column first", async () => {
    const { pdf } = await renderCvPdfWithInfo(profile, { template: "abidjan" });
    const read = await readCvText("pdf", new Uint8Array(pdf));
    expect(read.text.indexOf("Responsable entrepôt")).toBeGreaterThan(-1);
    expect(read.text.indexOf("Aya Koné")).toBeLessThan(
      read.text.indexOf("Responsable entrepôt"),
    );
  }, 30_000);

  it("« Tenir sur une page » tightens a long CV to one page", async () => {
    const long = {
      ...profile,
      experiences: [
        ...profile.experiences,
        ...profile.experiences,
        ...profile.experiences,
      ],
    };
    const loose = await renderCvPdfWithInfo(long, {
      template: "clair",
      style: { spacing: "aere", size: "l" },
    });
    expect(loose.pages).toBeGreaterThan(1);
    const fitted = await renderCvPdfWithInfo(long, {
      template: "clair",
      style: { spacing: "aere", size: "l", onePage: true },
    });
    expect(fitted.pages).toBeLessThan(loose.pages);
    expect(fitted.style.spacing).toBe("serre");
  }, 60_000);

  it("Letter format and optional sections render", async () => {
    const rich = {
      ...profile,
      projects: [
        {
          name: "Inventaire tournant",
          description: "Écarts de stock divisés par deux",
          link: null,
        },
      ],
      interests: ["Football"],
      referencesOnRequest: true,
    };
    const input = layoutInput(rich, {
      template: "tech",
      style: { format: "LETTER" },
    });
    expect(input.style.format).toBe("LETTER");
    const { pdf } = await renderCvPdfWithInfo(rich, {
      template: "tech",
      style: { format: "LETTER" },
    });
    const read = await readCvText("pdf", new Uint8Array(pdf));
    expect(read.text).toContain("Inventaire tournant");
    expect(read.text).toContain("Références disponibles sur demande");
  }, 30_000);
});

describe("deployment", () => {
  test("every PDF font file is traced into the server functions", async () => {
    const { PDF_FONT_FILES, fontFile } = await import("@/lib/cv/templates/pdf");
    const config = readFileSync("next.config.ts", "utf8");
    for (const { pkg, weights } of Object.values(PDF_FONT_FILES))
      for (const w of weights) expect(config).toContain(fontFile(pkg, w));
    expect(config).toContain('"/cv/editer": PDF_FONTS');
  });
});
