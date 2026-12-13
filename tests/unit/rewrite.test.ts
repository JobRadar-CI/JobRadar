import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analysisWithoutCv, analyzeCv } from "@/lib/cv/analyze";
import { parseCvText } from "@/lib/cv/parse-text";
import { cvToText, rewriteCv, scoreAfter } from "@/lib/cv/rewrite";
import { cvProfileSchema, emptyCvProfile } from "@/lib/cv/schema";

const NOW = "2026-12";
const text = readFileSync("tests/fixtures/cv-aya.txt", "utf8");
const original = parseCvText(text);
const analysis = analyzeCv({
  profile: original,
  text,
  pages: 1,
  source: "pdf",
  now: NOW,
});

describe("rewriteCv", () => {
  const answers = {
    "metric-1": "100 à 200",
    "metric-2": "Environ 80, pour 40 points de vente",
    "gap-1": "Une formation",
    "target-role": "Responsable logistique",
    availability: "Sous 1 mois",
    salary: "400 000 à 700 000 FCFA",
  };
  const { profile, changes } = rewriteCv({
    original,
    analysis,
    answers,
    now: NOW,
  });

  it("returns a valid profile", () => {
    expect(cvProfileSchema.safeParse(profile).success).toBe(true);
  });

  it("adds figures at the top of the right jobs", () => {
    const lagune = profile.experiences.find(
      (e) => e.company === "Lagune Logistique",
    )!;
    const ebene = profile.experiences.find(
      (e) => e.company === "Ébène Distribution",
    )!;
    expect(lagune.bullets[0]).toBe(
      "Commandes traitées par jour en moyenne : 100 à 200",
    );
    expect(ebene.bullets[0]).toBe(
      "Commandes traitées par jour en moyenne : environ 80, pour 40 points de vente",
    );
  });

  it("explains the gap with a dated line, newest jobs first", () => {
    expect(profile.experiences.map((e) => e.title)).toEqual([
      "Responsable entrepôt",
      "Formation",
      "Gestionnaire des stocks",
    ]);
    expect(profile.experiences[1]).toMatchObject({
      start: "2024-05",
      end: "2025-02",
    });
  });

  it("builds the profile summary from facts only", () => {
    expect(profile.headline).toBe("Responsable logistique");
    expect(profile.summary).toBe(
      "Responsable logistique, 5 ans d'expérience (Responsable entrepôt chez Lagune Logistique, Gestionnaire des stocks chez Ébène Distribution). Commandes traitées par jour en moyenne : 100 à 200. Maîtrise de SAP, Excel avancé et Word. Disponible sous 1 mois.",
    );
  });

  it("never puts the salary on the CV", () => {
    expect(cvToText(profile)).not.toMatch(/FCFA/);
  });

  it("lists every addition with its source", () => {
    expect(changes.map((c) => c.label)).toEqual([
      "Résultats chiffrés",
      "Résultats chiffrés",
      "Période expliquée",
      "Poste visé",
      "Profil ajouté",
    ]);
    expect(changes.every((c) => c.source)).toBe(true);
  });

  it("raises the score", () => {
    expect(scoreAfter(profile, NOW)).toBeGreaterThan(analysis.score + 20);
  });

  it("ignores private or vague answers", () => {
    const result = rewriteCv({
      original,
      analysis,
      answers: {
        "gap-1": "Une raison personnelle",
        "target-role": "Je veux changer de métier",
      },
      now: NOW,
    });
    expect(result.profile.experiences).toHaveLength(2);
    expect(result.profile.headline).toBe("Gestionnaire logistique");
    expect(result.changes.map((c) => c.label)).toEqual(["Profil ajouté"]);
  });

  it("ignores answers to questions that were not asked", () => {
    const result = rewriteCv({
      original,
      analysis,
      answers: { "last-job": "Pilote de ligne" },
      now: NOW,
    });
    expect(cvToText(result.profile)).not.toMatch(/Pilote/);
  });
});

describe("first CV without a document", () => {
  it("builds a CV from the 8 answers", () => {
    const { profile, changes } = rewriteCv({
      original: emptyCvProfile(),
      analysis: analysisWithoutCv(),
      answers: {
        "target-role": "Logistique",
        "last-job": "Magasinier chez Lagune Logistique, 2022 à 2024",
        education: "BTS en logistique, 2021",
        skills: "Word et Excel",
        languages: "Français et anglais",
        city: "Abidjan",
        availability: "Tout de suite",
      },
      account: { fullName: "Koffi Yao", email: "koffi@exemple.ci" },
      now: NOW,
    });
    expect(profile.identity).toMatchObject({
      fullName: "Koffi Yao",
      email: "koffi@exemple.ci",
    });
    expect(profile.experiences[0]).toMatchObject({
      title: "Magasinier",
      company: "Lagune Logistique",
      start: "2022",
      end: "2024",
    });
    expect(profile.education[0]).toEqual({
      degree: "BTS en logistique",
      school: null,
      year: "2021",
    });
    expect(profile.skills).toEqual(["Word", "Excel"]);
    expect(profile.languages).toEqual(["Français", "Anglais"]);
    expect(profile.summary).toMatch(/Disponible immédiatement\.$/);
    expect(changes.length).toBeGreaterThanOrEqual(6);
  });
});
