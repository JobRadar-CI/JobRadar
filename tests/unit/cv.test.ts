import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeCv, analysisWithoutCv } from "@/lib/cv/analyze";
import { parseDateRange, toYearMonth } from "@/lib/cv/dates";
import { sniffCvFile } from "@/lib/cv/file-type";
import { parseCvText } from "@/lib/cv/parse-text";
import {
  cvAnalysisSchema,
  cvProfileSchema,
  emptyCvProfile,
} from "@/lib/cv/schema";
import { findGaps, scoreCv } from "@/lib/cv/score";

const NOW = "2026-12";
const aya = readFileSync("tests/fixtures/cv-aya.txt", "utf8");

describe("dates", () => {
  it.each([
    ["mars 2021", "2021-03"],
    ["Janv. 2020", "2020-01"],
    ["03/2018", "2018-03"],
    ["2019", "2019"],
    ["août 2022", "2022-08"],
  ])("%s → %s", (input, expected) => {
    expect(toYearMonth(input)).toBe(expected);
  });

  it("reads ranges, open ranges and ignores phone numbers", () => {
    expect(parseDateRange("Mars 2025 – présent")).toMatchObject({
      start: "2025-03",
      current: true,
    });
    expect(parseDateRange("2018 à 2020")).toMatchObject({
      start: "2018",
      end: "2020",
    });
    expect(parseDateRange("Depuis juin 2023")).toMatchObject({
      start: "2023-06",
      current: true,
    });
    expect(parseDateRange("+225 07 08 12 34 56")).toBeNull();
    expect(parseDateRange("2023 - 2019")).toBeNull();
  });
});

describe("parseCvText", () => {
  const profile = parseCvText(aya);

  it("produces a valid CvProfile", () => {
    expect(cvProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("reads identity and contact details", () => {
    expect(profile.identity).toEqual({
      fullName: "Aya Koné",
      email: "aya.kone@exemple.ci",
      phone: "+2250708123456",
      city: "Abidjan",
    });
    expect(profile.headline).toBe("Gestionnaire logistique");
  });

  it("reads experiences with dates and bullets", () => {
    expect(profile.experiences).toHaveLength(2);
    expect(profile.experiences[0]).toMatchObject({
      title: "Responsable entrepôt",
      company: "Lagune Logistique",
      city: "Abidjan",
      start: "2025-03",
      current: true,
    });
    expect(profile.experiences[0]!.bullets).toHaveLength(2);
    expect(profile.experiences[1]).toMatchObject({
      title: "Gestionnaire des stocks",
      company: "Ébène Distribution",
      start: "2021-01",
      end: "2024-04",
    });
  });

  it("reads education, skills and languages", () => {
    expect(profile.education[0]).toMatchObject({
      degree: "Licence en gestion",
      year: "2020",
    });
    expect(profile.skills).toEqual(
      expect.arrayContaining([
        "SAP",
        "Excel avancé",
        "Word",
        "Gestion des stocks",
      ]),
    );
    expect(profile.languages).toEqual([
      "Français (courant)",
      "Anglais (intermédiaire)",
    ]);
  });

  it("never invents content", () => {
    const words = new Set(aya.toLowerCase().split(/[^\p{L}\d]+/u));
    const produced = [
      ...profile.experiences.flatMap((e) => [
        e.title,
        e.company ?? "",
        ...e.bullets,
      ]),
      ...profile.skills,
      ...profile.education.map((e) => e.degree),
    ];
    for (const text of produced) {
      for (const word of text
        .toLowerCase()
        .split(/[^\p{L}\d]+/u)
        .filter(Boolean)) {
        expect(words.has(word), `"${word}" is not in the CV`).toBe(true);
      }
    }
  });

  it("returns an empty profile for empty text", () => {
    expect(parseCvText("  \n ")).toEqual(emptyCvProfile());
  });
});

describe("score and analysis", () => {
  const profile = parseCvText(aya);

  it("finds the 10-month gap of 2024-2025", () => {
    expect(findGaps(profile, NOW)).toEqual([
      expect.objectContaining({ months: 10 }),
    ]);
  });

  it("scores with explicit criteria summing to the score", () => {
    const result = scoreCv({ profile, wordCount: 120, pages: 1, now: NOW });
    expect(result.criteria.reduce((s, c) => s + c.points, 0)).toBe(
      result.score,
    );
    expect(result.criteria.reduce((s, c) => s + c.max, 0)).toBe(100);
    expect(result.improvements).toEqual(
      expect.arrayContaining([
        "Aucun résultat chiffré",
        "Profil en haut du CV absent",
        "Trou de 10 mois non expliqué (2025)",
      ]),
    );
    expect(result.strengths[0]).toMatch(
      /^5 ans d'expérience, dernier poste : Responsable entrepôt$/,
    );
  });

  it("asks 5 to 8 targeted questions, first about figures", () => {
    const analysis = analyzeCv({
      profile,
      text: aya,
      pages: 1,
      source: "pdf",
      now: NOW,
    });
    expect(cvAnalysisSchema.safeParse(analysis).success).toBe(true);
    expect(analysis.questions.length).toBeGreaterThanOrEqual(5);
    expect(analysis.questions.length).toBeLessThanOrEqual(8);
    expect(analysis.questions[0]!.text).toBe(
      "Chez **Lagune Logistique**, combien de commandes gérais-tu en moyenne par jour ?",
    );
    expect(analysis.questions.map((q) => q.id)).toContain("gap-1");
    expect(new Set(analysis.questions.map((q) => q.id)).size).toBe(
      analysis.questions.length,
    );
    expect(analysis.targetScore).toBeGreaterThan(analysis.score);
  });

  it("builds a first CV from 8 questions when there is none", () => {
    expect(analysisWithoutCv().questions).toHaveLength(8);
  });
});

describe("sniffCvFile", () => {
  const bytes = (...b: number[]) => new Uint8Array(b);
  it("recognises files by content", () => {
    expect(sniffCvFile(new TextEncoder().encode("%PDF-1.7\n..."))).toBe("pdf");
    expect(sniffCvFile(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(
      sniffCvFile(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)),
    ).toBe("png");
    const docx = new Uint8Array([
      0x50,
      0x4b,
      0x03,
      0x04,
      ...new TextEncoder().encode("..word/document.xml"),
    ]);
    expect(sniffCvFile(docx)).toBe("docx");
  });
  it("rejects a renamed executable or a plain zip", () => {
    expect(sniffCvFile(new TextEncoder().encode("MZ\x90\x00"))).toBeNull();
    expect(sniffCvFile(bytes(0x50, 0x4b, 0x03, 0x04, 0x00))).toBeNull();
  });
});
