import { describe, expect, test } from "vitest";
import { reviewByRules } from "@/lib/interview/coach";
import {
  COMMON_QUESTIONS,
  findQuestion,
  guessSector,
  SECTORS,
  sectorBySlug,
} from "@/lib/interview/questions";

describe("interview questions", () => {
  test("the requested sectors exist, each with at least 5 questions and tips", () => {
    for (const slug of [
      "commerce",
      "comptabilite",
      "batiment",
      "informatique",
      "banque",
    ])
      expect(sectorBySlug(slug)?.questions.length).toBeGreaterThanOrEqual(5);
    const all = [...COMMON_QUESTIONS, ...SECTORS.flatMap((s) => s.questions)];
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(q.question.length).toBeGreaterThan(10);
      expect(q.why.length).toBeGreaterThan(5);
      expect(q.tip.length).toBeGreaterThan(20);
    }
    expect(findQuestion("compta-ecart")?.question).toMatch(/rapprochement/);
    expect(findQuestion("defaut")?.question).toBe(
      "Quel est ton principal défaut\u00a0?",
    );
    expect(findQuestion("inconnue")).toBeNull();
  });

  test("the sector is guessed from a job title, never forced", () => {
    expect(guessSector("Comptable confirmé")).toBe("comptabilite");
    expect(guessSector("Conducteur de travaux BTP")).toBe("batiment");
    expect(guessSector("Développeur web")).toBe("informatique");
    expect(guessSector("Chargé de clientèle banque")).toBe("banque");
    expect(guessSector("Magasinier")).toBe("logistique");
    expect(guessSector("Gestionnaire des stocks")).toBe("logistique");
    expect(guessSector("Pilote de ligne")).toBeNull();
    expect(guessSector(null)).toBeNull();
  });
});

describe("demo interview coach", () => {
  const q = findQuestion("difficulte")!;

  test("a short answer gets clear advice", () => {
    const f = reviewByRules(q, "On a eu un souci avec un client.");
    expect(f.improvements.join(" ")).toMatch(/Développe/);
    expect(f.improvements.join(" ")).toMatch(/Parle de toi/);
    expect(f.improvements.join(" ")).toMatch(/chiffre/);
  });

  test("a structured answer is recognised", () => {
    const answer =
      "L’an dernier, un fournisseur a livré avec deux semaines de retard alors que nous avions 40 commandes à servir. " +
      "J’ai appelé chaque client pour donner un nouveau délai, j’ai trouvé un second fournisseur à Yopougon et j’ai réorganisé les tournées. " +
      "Résultat : 35 commandes livrées à temps et aucun client perdu.";
    const f = reviewByRules(q, answer);
    expect(f.strengths).toHaveLength(4);
    expect(f.improvements).toEqual([]);
  });

  test("criticising a former employer is flagged", () => {
    const f = reviewByRules(
      q,
      "Mon patron était incompétent, je suis parti parce que tout était nul là-bas.",
    );
    expect(f.improvements.join(" ")).toMatch(/critiquer/);
  });

  test("closing questions: asking real questions is what counts", () => {
    const f = reviewByRules(
      findQuestion("questions")!,
      "Oui : quelles seront mes missions les trois premiers mois ?",
    );
    expect(f.strengths.join(" ")).toMatch(/vraies questions/);
  });
});
