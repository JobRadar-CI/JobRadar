import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/admin/csv";
import { featuresToText, parseFeatures } from "@/lib/admin/plan-form";

describe("back-office CSV export (M10)", () => {
  it("quotes cells and doubles inner quotes", () => {
    expect(csvCell('Aya "la pro"')).toBe('"Aya ""la pro"""');
    expect(csvCell(null)).toBe("");
    expect(csvCell(1500)).toBe('"1500"');
  });

  it("neutralises spreadsheet formulas", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("+225 07")).toBe('"\'+225 07"');
    expect(csvCell("@cmd")).toBe('"\'@cmd"');
  });

  it("writes a BOM, ';' separators and CRLF lines", () => {
    const out = toCsv(["Nom", "Ville"], [["Aya", "Abidjan"]]);
    expect(out.startsWith("﻿")).toBe(true);
    expect(out).toBe('﻿"Nom";"Ville"\r\n"Aya";"Abidjan"\r\n');
  });
});

describe("plan features form (M10)", () => {
  it("reads one 'label : value' per line and ignores the rest", () => {
    expect(
      parseFeatures(
        "Messages à Radar : 300 / jour\n\nsans valeur\n: rien\nLettres : oui",
      ),
    ).toEqual([
      { label: "Messages à Radar", value: "300 / jour" },
      { label: "Lettres", value: "oui" },
    ]);
  });

  it("round-trips the stored features", () => {
    const features = [
      { label: "CV refaits", value: "illimité" },
      { label: "Lettres", value: "oui" },
    ];
    expect(parseFeatures(featuresToText(features))).toEqual(features);
    expect(featuresToText("pas un tableau")).toBe("");
  });

  it("keeps 12 lines at most", () => {
    const text = Array.from({ length: 20 }, (_, i) => `L${i} : v`).join("\n");
    expect(parseFeatures(text)).toHaveLength(12);
  });
});
