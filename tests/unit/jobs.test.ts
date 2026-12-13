import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/cron";
import { dedupeBatch } from "@/lib/jobs/dedupe";
import {
  cosine,
  embedText,
  EMBEDDING_DIMENSION,
  getEmbedder,
} from "@/lib/jobs/embed";
import { enrichByRules, SCAM_SIGNALS } from "@/lib/jobs/enrich";
import {
  cleanTitle,
  fingerprint,
  normalizeCity,
  normalizeContract,
  offerDates,
  parseSalaryFcfa,
} from "@/lib/jobs/normalize";
import { probeSource } from "@/lib/jobs/probe";
import { demoJobsForDay, demoSource } from "@/lib/jobs/sources/demo";
import { configuredSources } from "@/lib/jobs/sources";
import { manualSource } from "@/lib/jobs/sources/manual";
import { normalizedJobSchema, type NormalizedJob } from "@/lib/jobs/types";

const NOW = new Date("2026-12-14T12:00:00Z");
const DAY = 86_400_000;

function job(overrides: Partial<NormalizedJob> = {}): NormalizedJob {
  return {
    externalId: "x-1",
    title: "Responsable entrepôt",
    company: "Lagune Logistique",
    city: "Abidjan · Yopougon",
    country: "CI",
    contractType: "CDI",
    salaryMin: 450_000,
    salaryMax: 600_000,
    currency: "XOF",
    description:
      "Gestion d’un entrepôt, encadrement de 15 personnes. 5 ans d’expérience, SAP et Excel.",
    skills: [],
    applyUrl: "https://jobs.example.com/demo/x-1",
    publishedAt: new Date(NOW.getTime() - DAY),
    expiresAt: new Date(NOW.getTime() + 30 * DAY),
    ...overrides,
  };
}

describe("normalisation", () => {
  it("cleans titles", () => {
    expect(cleanTitle("Responsable  entrepôt (H/F) - URGENT")).toBe(
      "Responsable entrepôt",
    );
    expect(cleanTitle("COMMERCIAL TERRAIN")).toBe("Commercial terrain");
    expect(cleanTitle("<b>Comptable</b>")).toBe("Comptable");
    expect(cleanTitle("Chargé(e) de recrutement")).toBe(
      "Chargé(e) de recrutement",
    );
    expect(cleanTitle("URGENT recrutement agents logistique")).toBe(
      "Agents logistique",
    );
    expect(cleanTitle("Avis de recrutement : Comptable")).toBe("Comptable");
    expect(cleanTitle("  ")).toBeNull();
  });

  it("finds Ivorian cities and Abidjan communes", () => {
    expect(normalizeCity("Zone 4, Marcory")).toBe("Abidjan · Marcory");
    expect(normalizeCity("cocody riviera 3")).toBe("Abidjan · Cocody");
    expect(normalizeCity("San Pedro, Côte d'Ivoire")).toBe("San-Pédro");
    expect(normalizeCity("Télétravail")).toBe("Télétravail");
    expect(normalizeCity("Assinie")).toBe("Assinie");
    expect(normalizeCity(null)).toBeNull();
  });

  it("maps contract types", () => {
    expect(normalizeContract("CDD 12 mois")).toBe("CDD");
    expect(normalizeContract("Contrat à durée indéterminée")).toBe("CDI");
    expect(normalizeContract("Stage 6 mois")).toBe("Stage");
    expect(normalizeContract("Freelance / mission")).toBe("Freelance");
    expect(normalizeContract("Intérim")).toBe("Intérim");
    expect(normalizeContract("")).toBeNull();
  });

  it("reads FCFA salaries", () => {
    expect(parseSalaryFcfa("450 000 - 600 000 FCFA")).toEqual({
      min: 450_000,
      max: 600_000,
    });
    expect(parseSalaryFcfa("entre 500.000 et 700.000 FCFA")).toEqual({
      min: 500_000,
      max: 700_000,
    });
    expect(parseSalaryFcfa("600k - 900k FCFA")).toEqual({
      min: 600_000,
      max: 900_000,
    });
    expect(parseSalaryFcfa("1,5 million")).toEqual({
      min: 1_500_000,
      max: 1_500_000,
    });
    expect(parseSalaryFcfa("À négocier")).toEqual({ min: null, max: null });
    expect(parseSalaryFcfa("5 ans")).toEqual({ min: null, max: null });
  });

  it("caps offers at 45 days and refuses future dates", () => {
    const dates = offerDates(
      "2026-12-01T00:00:00Z",
      "2027-06-01T00:00:00Z",
      NOW,
    );
    expect(dates.expiresAt.toISOString()).toBe("2027-01-15T00:00:00.000Z");
    expect(offerDates("2030-01-01", null, NOW).publishedAt).toEqual(NOW);
  });

  it("gives the same fingerprint to the same offer written differently", () => {
    const a = fingerprint({
      title: "Comptable confirmé",
      company: "Banque Akwaba SA",
      city: "Abidjan · Plateau",
    });
    const b = fingerprint({
      title: "COMPTABLE CONFIRME",
      company: "Banque Akwaba",
      city: "Abidjan · Cocody",
    });
    expect(a).toBe(b);
  });
});

describe("demo source", () => {
  it("is deterministic and fictional", () => {
    expect(demoJobsForDay(20_000)).toEqual(demoJobsForDay(20_000));
    for (const raw of demoJobsForDay(20_000)) {
      if (raw.url) expect(new URL(raw.url).hostname).toBe("jobs.example.com");
    }
  });

  it("normalizes every demo offer into a valid job", async () => {
    const raws = await demoSource.fetchJobs({
      country: "CI",
      since: new Date(Date.now() - 7 * DAY),
    });
    expect(raws.length).toBeGreaterThan(20);
    for (const raw of raws) {
      const normalized = demoSource.normalize(raw, new Date());
      expect(normalizedJobSchema.safeParse(normalized).success).toBe(true);
    }
    expect(
      await demoSource.fetchJobs({ country: "SN", since: new Date(0) }),
    ).toEqual([]);
  });

  it("probes volume per day and per city", async () => {
    const report = await probeSource(demoSource, 7);
    expect(report.unique).toBeGreaterThan(10);
    expect(report.unique).toBeLessThanOrEqual(report.usable);
    expect(Object.values(report.perCity).reduce((a, b) => a + b, 0)).toBe(
      report.unique,
    );
  });
});

describe("manual source", () => {
  it("validates admin input", () => {
    const ok = manualSource.normalize(
      {
        id: "m-1",
        title: "Caissière",
        company: "Supermarché Lumière",
        city: "Bouaké",
        contract: "CDD",
        description: "Encaissement et accueil des clients en magasin.",
      },
      NOW,
    );
    expect(ok?.city).toBe("Bouaké");
    expect(ok?.contractType).toBe("CDD");
    expect(
      manualSource.normalize({ id: "m-2", title: "x" } as never, NOW),
    ).toBeNull();
  });
});

describe("deduplication", () => {
  it("keeps one copy per id and per fingerprint, the most recent", () => {
    const older = job({
      externalId: "a",
      publishedAt: new Date(NOW.getTime() - 3 * DAY),
    });
    const repost = job({ externalId: "b", title: "RESPONSABLE ENTREPÔT" });
    const sameId = job({
      externalId: "a",
      publishedAt: new Date(NOW.getTime() - 4 * DAY),
    });
    const other = job({ externalId: "c", title: "Comptable" });
    const { kept, duplicates } = dedupeBatch([older, repost, sameId, other]);
    expect(kept.map((j) => j.externalId).sort()).toEqual(["b", "c"]);
    expect(duplicates).toBe(2);
  });
});

describe("enrichment and scam detection", () => {
  it("categorises and extracts skills from a normal offer", () => {
    const e = enrichByRules(job());
    expect(e.category).toBe("Logistique et transport");
    expect(e.experienceLevel).toBe("confirme");
    expect(e.skills).toEqual(
      expect.arrayContaining(["SAP", "Excel", "Encadrement d’équipe"]),
    );
    expect(e.scamSignals).toEqual([]);
    expect(e.isSuspicious).toBe(false);
    expect(e.trustScore).toBeGreaterThanOrEqual(80);
  });

  it("flags fees, unrealistic promises, personal contact and no company", () => {
    const e = enrichByRules(
      job({
        company: null,
        applyUrl: null,
        salaryMin: 1_000_000,
        salaryMax: 1_000_000,
        title: "Hôtesse d’accueil, gagnez 1 million par mois",
        description:
          "Revenus garantis sans diplôme. Envoyez 5 000 F par Mobile Money pour réserver votre place. Appelez le 05 00 00 00 00.",
      }),
    );
    expect(e.scamSignals).toEqual([
      SCAM_SIGNALS.fees,
      SCAM_SIGNALS.unrealistic,
      SCAM_SIGNALS.personalContact,
      SCAM_SIGNALS.noCompany,
    ]);
    expect(e.isSuspicious).toBe(true);
    expect(e.trustScore).toBe(0);
  });

  it("flags application fees on their own", () => {
    const e = enrichByRules(
      job({
        description:
          "Frais de dossier de 10 000 FCFA à payer avant l’entretien.",
      }),
    );
    expect(e.scamSignals).toContain(SCAM_SIGNALS.fees);
    expect(e.isSuspicious).toBe(true);
  });

  it("recognises beginner offers", () => {
    expect(
      enrichByRules(
        job({ description: "Débutant accepté, permis A apprécié." }),
      ).experienceLevel,
    ).toBe("debutant");
  });

  it("flags the suspicious demo offers and only them", async () => {
    const raws = await demoSource.fetchJobs({
      country: "CI",
      since: new Date(Date.now() - 30 * DAY),
    });
    for (const raw of raws) {
      const normalized = demoSource.normalize(raw, new Date())!;
      expect(enrichByRules(normalized).isSuspicious).toBe(raw.company === null);
    }
  });
});

describe("embeddings", () => {
  it("produces unit vectors of the column size", async () => {
    const [v] = await getEmbedder().embed(["Responsable logistique à Abidjan"]);
    expect(v).toHaveLength(EMBEDDING_DIMENSION);
    expect(cosine(v!, v!)).toBeCloseTo(1, 4);
  });

  it("puts similar jobs closer than unrelated ones", () => {
    const logistics = embedText(
      "Responsable entrepôt logistique gestion des stocks SAP",
    );
    const stock = embedText(
      "Gestionnaire des stocks logistique inventaires SAP",
    );
    const nurse = embedText("Infirmier diplômé d'État soins aux patients");
    expect(cosine(logistics, stock)).toBeGreaterThan(
      cosine(logistics, nurse) + 0.2,
    );
  });

  it("refuses an unknown provider instead of guessing", () => {
    expect(() => getEmbedder("voyage")).toThrow(/not implemented/);
  });
});

describe("configuration", () => {
  it("uses the demo source outside production only", () => {
    expect(configuredSources({}).sources.map((s) => s.name)).toEqual(["demo"]);
    expect(configuredSources({ VERCEL_ENV: "production" }).sources).toEqual([]);
    expect(
      configuredSources({
        VERCEL_ENV: "production",
        JOBRADAR_CATALOG_SOURCE: "demo",
      }).unknown,
    ).toEqual(["demo"]);
    expect(
      configuredSources({ JOBRADAR_CATALOG_SOURCE: "techmap" }).unknown,
    ).toEqual(["techmap"]);
  });

  it("protects the cron route with the shared secret", () => {
    const secret = "s".repeat(32);
    expect(isCronAuthorized(`Bearer ${secret}`, secret)).toBe(true);
    expect(isCronAuthorized(`Bearer ${"t".repeat(32)}`, secret)).toBe(false);
    expect(isCronAuthorized(null, secret)).toBe(false);
    expect(isCronAuthorized("Bearer short", "short")).toBe(false);
    expect(isCronAuthorized(`Bearer ${secret}`, undefined)).toBe(false);
  });
});
