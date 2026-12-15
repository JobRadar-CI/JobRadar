import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCvText } from "@/lib/cv/parse-text";
import {
  companyInitials,
  publishedLabel,
  salaryLabel,
  shortCity,
} from "@/lib/jobs/display";
import { cosine, embedText } from "@/lib/jobs/embed";
import { enrichByRules } from "@/lib/jobs/enrich";
import { embeddingText } from "@/lib/jobs/pipeline";
import { demoJobsForDay, demoSource } from "@/lib/jobs/sources/demo";
import {
  buildMatchProfile,
  profileEmbeddingText,
} from "@/lib/matching/profile";
import {
  baseCity,
  scoreMatch,
  verdictFor,
  type MatchJob,
  type MatchProfile,
} from "@/lib/matching/score";

const NOW = new Date("2026-12-14T12:00:00Z");
const HOUR = 3_600_000;

const aya: MatchProfile = {
  headline: "Responsable logistique",
  city: "Abidjan",
  mobility: null,
  yearsExperience: 5,
  contracts: [],
  targetRoles: [],
  skills: ["SAP", "Excel avancé", "Gestion des stocks"],
};

const warehouse: MatchJob = {
  title: "Responsable entrepôt",
  city: "Abidjan · Yopougon",
  contractType: "CDI",
  experienceLevel: "confirme",
  publishedAt: new Date(NOW.getTime() - 2 * HOUR),
  skills: ["SAP", "Excel", "Encadrement d’équipe"],
};

describe("scoreMatch", () => {
  it("adds the five parts and explains them", () => {
    const r = scoreMatch(aya, warehouse, 0.4, NOW);
    expect(r.parts).toEqual({
      similarity: 50,
      city: 20,
      contract: 10,
      level: 10,
      freshness: 10,
    });
    expect(r.score).toBe(100);
    expect(r.reasons[0]).toEqual({
      ok: true,
      text: "2 compétences sur 3 : SAP, Excel",
    });
    expect(r.reasons.map((x) => x.text)).toEqual(
      expect.arrayContaining([
        "5 ans d’expérience : ton niveau correspond",
        "À Yopougon, Abidjan, dans ta ville",
        "CDI, un poste stable",
      ]),
    );
    // Good news first, then what to watch.
    const firstWarning = r.reasons.findIndex((x) => !x.ok);
    expect(r.reasons.slice(firstWarning).every((x) => !x.ok)).toBe(true);
  });

  it("stays between 0 and 100 and lowers unrelated, far, old offers", () => {
    const far = scoreMatch(
      aya,
      {
        ...warehouse,
        city: "Korhogo",
        contractType: "Stage",
        experienceLevel: "senior",
        publishedAt: new Date(NOW.getTime() - 40 * 24 * HOUR),
      },
      0.01,
      NOW,
    );
    expect(far.score).toBeGreaterThanOrEqual(0);
    expect(far.score).toBeLessThan(20);
    expect(far.reasons.filter((x) => !x.ok).map((x) => x.text)).toEqual(
      expect.arrayContaining([
        "À Korhogo, loin de Abidjan",
        "Stage : en dessous de ton expérience",
        "Expérience demandée : 7 ans et plus",
      ]),
    );
  });

  it("respects mobility and unknown data", () => {
    const mobile = scoreMatch(
      { ...aya, mobility: "Toute la Côte d’Ivoire" },
      { ...warehouse, city: "Bouaké" },
      0.3,
      NOW,
    );
    expect(mobile.parts.city).toBe(14);
    const unknown = scoreMatch(
      { ...aya, city: null, yearsExperience: null },
      { ...warehouse, contractType: null, publishedAt: null },
      0.3,
      NOW,
    );
    expect(unknown.parts).toMatchObject({
      city: 10,
      level: 5,
      contract: 5,
      freshness: 3,
    });
  });

  it("follows the contracts the user asked for", () => {
    const r = scoreMatch({ ...aya, contracts: ["CDD"] }, warehouse, 0.3, NOW);
    expect(r.parts.contract).toBe(3);
  });

  it("names the verdict", () => {
    expect(verdictFor(94)).toBe("Excellente correspondance");
    expect(verdictFor(72)).toBe("Bonne correspondance");
    expect(verdictFor(55)).toBe("Correspondance moyenne");
    expect(verdictFor(20)).toBe("Correspondance faible");
  });

  it("groups Abidjan communes", () => {
    expect(baseCity("Abidjan · Cocody")).toBe("abidjan");
    expect(baseCity("Yopougon, Abidjan")).toBe("abidjan");
    expect(baseCity("San-Pédro")).toBe("san-pedro");
  });
});

describe("matching a real CV against the demo catalogue", () => {
  it("ranks logistics offers first for a logistics profile", () => {
    const cv = parseCvText(readFileSync("tests/fixtures/cv-aya.txt", "utf8"));
    const profile = buildMatchProfile(cv, {
      city: null,
      mobility: null,
      targetRole: null,
      yearsExperience: null,
    });
    expect(profile.city).toBe("Abidjan");
    expect(profile.yearsExperience).toBeGreaterThanOrEqual(4);
    const me = embedText(profileEmbeddingText(cv, profile));
    const seen = new Map<string, number>();
    for (let day = 20_400; day < 20_430; day++) {
      for (const raw of demoJobsForDay(day)) {
        const job = demoSource.normalize(raw, NOW)!;
        const e = enrichByRules(job);
        if (e.isSuspicious || seen.has(job.title)) continue;
        const sim = cosine(me, embedText(embeddingText(job, e.skills)));
        const r = scoreMatch(
          profile,
          { ...job, experienceLevel: e.experienceLevel, skills: e.skills },
          sim,
          NOW,
        );
        seen.set(job.title, r.parts.similarity);
      }
    }
    const ranked = [...seen.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([title]) => title);
    expect(ranked.slice(0, 2).sort()).toEqual([
      "Gestionnaire des stocks",
      "Responsable entrepôt",
    ]);
    expect(seen.get("Infirmier diplômé d’État")).toBeLessThan(10);
  });
});

describe("display helpers", () => {
  it("formats offers for the cards", () => {
    expect(companyInitials("Lagune Logistique")).toBe("LL");
    expect(companyInitials("Ébène Telecom")).toBe("ÉT");
    expect(companyInitials("Cabinet Talents d’Éburnie")).toBe("CT");
    expect(companyInitials(null)).toBe("?");
    expect(salaryLabel(450_000, 600_000)).toBe("450 000 – 600 000 FCFA");
    expect(salaryLabel(null, 300_000)).toBe("300 000 FCFA");
    expect(salaryLabel(null, null)).toBe("Salaire non précisé");
    expect(
      publishedLabel(new Date(NOW.getTime() - 2 * HOUR).toISOString(), NOW),
    ).toBe("il y a 2 h");
    expect(
      publishedLabel(new Date(NOW.getTime() - 30 * HOUR).toISOString(), NOW),
    ).toBe("hier");
    expect(
      publishedLabel(new Date(NOW.getTime() - 72 * HOUR).toISOString(), NOW),
    ).toBe("il y a 3 j");
    expect(shortCity("Abidjan · Plateau")).toBe("Plateau");
    expect(shortCity("Bouaké")).toBe("Bouaké");
  });
});

describe("experience above the offer's level", () => {
  it("meets the requirement: no warning that contradicts a high score", () => {
    const r = scoreMatch(
      aya,
      { ...warehouse, experienceLevel: "junior" },
      0.4,
      NOW,
    );
    expect(r.parts.level).toBe(10);
    expect(r.reasons).toContainEqual({
      ok: true,
      text: "5 ans d’expérience : plus que l’expérience demandée",
    });
    expect(r.reasons.some((x) => !x.ok && /junior/.test(x.text))).toBe(false);
  });
});
