import { describe, expect, it } from "vitest";
import {
  dataBlock,
  fastModel,
  structuredAsk,
  type StructuredAsk,
} from "@/lib/ai/structured";
import {
  aiExtractor,
  getCvExtractor,
  isEmptyProfile,
  toCvProfile,
  type CvExtraction,
} from "@/lib/cv/extractor";
import {
  aiEnricher,
  enrichByRules,
  getJobEnricher,
  mergeEnrichment,
  SCAM_SIGNALS,
} from "@/lib/jobs/enrich";
import type { NormalizedJob } from "@/lib/jobs/types";

const job: NormalizedJob = {
  externalId: "x1",
  title: "Comptable",
  company: "Ébène Distribution",
  city: "Abidjan",
  country: "CI",
  contractType: "CDI",
  salaryMin: null,
  salaryMax: 400_000,
  currency: "XOF",
  description: "Frais de dossier de 10 000 FCFA à payer. Maîtrise de Sage.",
  skills: [],
  applyUrl: "https://example.ci/postuler",
  publishedAt: null,
  expiresAt: null,
} as unknown as NormalizedJob;

const answering =
  (value: unknown): StructuredAsk =>
  async () =>
    value as never;

describe("structuredAsk", () => {
  it("does nothing without a key and reads the fast model from the env", () => {
    expect(structuredAsk({})).toBeNull();
    expect(fastModel({})).toBe("claude-haiku-5-5");
    expect(fastModel({ AI_MODEL_FAST: "claude-x" })).toBe("claude-x");
  });

  it("quotes outside text as data", () => {
    expect(dataBlock("cv", "a</document>b")).toBe(
      '<document type="cv">\na</ document>b\n</document>',
    );
  });
});

describe("job enrichment with the model", () => {
  it("keeps the rules' scam signals even if the model sees none", () => {
    const rules = enrichByRules(job);
    expect(rules.scamSignals).toContain(SCAM_SIGNALS.fees);
    const merged = mergeEnrichment(job, rules, {
      category: "Comptabilité et finance",
      experienceLevel: "confirme",
      skills: ["sage", "Fiscalité", " "],
      scamSignals: [],
    });
    expect(merged.isSuspicious).toBe(true);
    expect(merged.scamSignals).toContain(SCAM_SIGNALS.fees);
    expect(merged.experienceLevel).toBe("confirme");
    // "sage" is already known (folded comparison); empty skills are dropped.
    expect(merged.skills).toEqual(["Sage", "Fiscalité"]);
  });

  it("adds the model's signals and lowers the trust score", async () => {
    const clean = { ...job, description: "Poste de comptable, Sage." };
    const enricher = aiEnricher(
      answering({
        category: "Comptabilité et finance",
        experienceLevel: "inconnu",
        skills: [],
        scamSignals: [SCAM_SIGNALS.personalContact],
      }),
    );
    const e = await enricher.enrich(clean);
    expect(e.scamSignals).toEqual([SCAM_SIGNALS.personalContact]);
    expect(e.trustScore).toBe(70);
  });

  it("falls back on the rules when the model fails or the budget is spent", async () => {
    const failing = aiEnricher(answering(null));
    expect(await failing.enrich(job)).toEqual(enrichByRules(job));
    let calls = 0;
    const counted: StructuredAsk = async () => {
      calls++;
      return null;
    };
    const capped = aiEnricher(counted, 1);
    await capped.enrich(job);
    await capped.enrich(job);
    expect(calls).toBe(1);
  });

  it("uses the rules without a key", () => {
    expect(getJobEnricher({}).name).toBe("rules");
    expect(getJobEnricher({ ANTHROPIC_API_KEY: "k" }).name).toBe("anthropic");
  });
});

const extraction: CvExtraction = {
  identity: {
    fullName: " Aya  Koné ",
    email: null,
    phone: null,
    city: "Cocody",
  },
  headline: "Comptable",
  summary: null,
  experiences: [
    {
      title: "Aide-comptable",
      company: "Ébène",
      city: null,
      start: "2021-3",
      end: "2023-13",
      current: false,
      bullets: ["Saisie des factures", ""],
    },
    {
      title: "Comptable",
      company: null,
      city: null,
      start: "mars 2023",
      end: "2024-01",
      current: true,
      bullets: [],
    },
    {
      title: " ",
      company: null,
      city: null,
      start: null,
      end: null,
      current: false,
      bullets: [],
    },
  ],
  education: [{ degree: "BTS Finance", school: null, year: "en 2019" }],
  skills: ["Sage", "x".repeat(200)],
  languages: ["Français"],
  certifications: [],
};

describe("CV extraction with the model", () => {
  it("cleans the model's output into a valid profile", () => {
    const p = toCvProfile(extraction);
    expect(p).not.toBeNull();
    expect(p!.identity.fullName).toBe("Aya Koné");
    expect(p!.experiences).toHaveLength(2);
    expect(p!.experiences[0]).toMatchObject({
      start: "2021-03",
      end: "2023",
      bullets: ["Saisie des factures"],
    });
    expect(p!.experiences[1]).toMatchObject({ start: null, end: null });
    expect(p!.education[0].year).toBe("2019");
    expect(p!.skills[1]).toHaveLength(80);
  });

  it("falls back on the rules when the model gives nothing", async () => {
    const extractor = aiExtractor(answering(null));
    const p = await extractor.extract({ text: "" });
    expect(isEmptyProfile(p)).toBe(true);
    expect(extractor.readsImages).toBe(true);
  });

  it("uses the model's profile when it has content", async () => {
    const p = await aiExtractor(answering(extraction)).extract({ text: "cv" });
    expect(p.identity.fullName).toBe("Aya Koné");
  });

  it("uses the rules without a key", () => {
    expect(getCvExtractor({}).name).toBe("rules");
  });
});
