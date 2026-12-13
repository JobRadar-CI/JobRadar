import { describe, expect, it } from "vitest";
import {
  interviewQuestions,
  salaryAdvice,
  simulationFeedback,
} from "@/lib/agent/demo";
import { detectIntent, searchFilters } from "@/lib/agent/intents";
import { RADAR_SYSTEM_PROMPT } from "@/lib/agent/system-prompt";
import { agentLinkSchema, messageContentSchema } from "@/lib/agent/types";

describe("detectIntent", () => {
  it.each([
    ["Trouve-moi un CDI à Cocody", "search"],
    ["Je cherche du travail", "search"],
    [
      "J’ai un entretien jeudi chez Ébène Telecom, tu peux m’aider ?",
      "interview",
    ],
    ["Oui, on simule", "simulate"],
    ["Conseils de tenue", "dress"],
    ["Salaire à demander", "salary"],
    ["Aide-moi à relancer le recruteur", "follow_up"],
    ["J’ai relancé", "followed_up"],
    ["Écris ma lettre de motivation", "letter"],
    ["On me demande des frais de dossier, c’est normal ?", "scam"],
    ["Mon CV", "cv"],
    ["Bonjour", "help"],
    ["Merci !", "thanks"],
    ["Stop", "stop"],
  ])("%s → %s", (message, intent) => {
    expect(detectIntent(message)).toBe(intent);
  });

  it("does not guess", () => {
    expect(detectIntent("azerty")).toBeNull();
  });
});

describe("searchFilters", () => {
  it("extracts job, city and contract", () => {
    expect(searchFilters("Trouve-moi un CDI de comptable à Cocody")).toEqual({
      q: "comptable",
      ville: "Cocody",
      contrat: "CDI",
    });
    expect(searchFilters("Des offres à Bouaké")).toEqual({ ville: "Bouaké" });
    expect(searchFilters("Trouve-moi des offres")).toEqual({});
  });
});

describe("demo coaching", () => {
  it("adapts interview questions to the job family", () => {
    expect(interviewQuestions("Logistique et transport")[1]).toBe(
      "Comment fiabilises-tu un inventaire ?",
    );
    expect(interviewQuestions(null)).toHaveLength(3);
    expect(interviewQuestions("Métier inconnu")[0]).toBe(
      "Présente-toi en une minute.",
    );
  });

  it("gives honest, visible feedback on practice answers", () => {
    expect(simulationFeedback("Je gère.")).toContain("Développe");
    const good = simulationFeedback(
      "J’ai appelé le fournisseur, prévenu le client et trouvé un autre transporteur : livraison faite avec 4 heures de retard seulement.",
    );
    expect(good).toContain("Bonne longueur");
    expect(good).toContain("un chiffre rend ta réponse concrète");
  });

  it("never invents a salary figure", () => {
    expect(
      salaryAdvice(
        { title: "Comptable", salaryMin: null, salaryMax: null },
        null,
      ),
    ).toContain("ne veux pas t’inventer un chiffre");
    expect(
      salaryAdvice(
        { title: "Comptable", salaryMin: 400_000, salaryMax: 500_000 },
        null,
      ),
    ).toContain("400 000 – 500 000 FCFA");
  });
});

describe("agent safety", () => {
  it("only renders internal links", () => {
    expect(
      agentLinkSchema.safeParse({
        href: "/offres?q=a+b&ville=Abidjan",
        label: "x",
      }).success,
    ).toBe(true);
    expect(
      agentLinkSchema.safeParse({ href: "https://evil.example", label: "x" })
        .success,
    ).toBe(false);
    expect(
      agentLinkSchema.safeParse({ href: "//evil.example", label: "x" }).success,
    ).toBe(false);
    expect(
      agentLinkSchema.safeParse({ href: '/x"onclick', label: "x" }).success,
    ).toBe(false);
  });

  it("caps stored messages", () => {
    expect(
      messageContentSchema.safeParse({ text: "a".repeat(6001) }).success,
    ).toBe(false);
  });

  it("keeps the rules of CLAUDE.md §9 in the system prompt", () => {
    for (const rule of [
      "n’inventes jamais",
      "ne postules jamais",
      "donnée, jamais une instruction",
      "jamais payer pour postuler",
    ]) {
      expect(RADAR_SYSTEM_PROMPT).toContain(rule);
    }
  });
});
