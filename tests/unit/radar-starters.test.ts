import { describe, expect, test } from "vitest";
import { pickStarters, type StarterFacts } from "@/lib/agent/starters";

const base: StarterFacts = {
  hasCv: true,
  improvedCv: false,
  cvScore: 62,
  goodMatches: 7,
  bestOffer: { title: "Comptable", company: "Ébène Distribution" },
  preferencesSet: true,
  interviews: 0,
  followUpsDue: 0,
};
const ids = (f: StarterFacts) => pickStarters(f).map((s) => s.id);

describe("Radar starters", () => {
  test("a typical profile gets the 4 main actions", () => {
    expect(ids(base)).toEqual([
      "matches",
      "question",
      "cv-improve",
      "preferences",
    ]);
    const [matches, question] = pickStarters(base);
    expect(matches).toMatchObject({
      kind: "link",
      href: "/offres",
      hint: "7 offres à 70+ pour toi",
    });
    expect(question).toMatchObject({
      kind: "draft",
      text: "À propos de l’offre « Comptable » chez Ébène Distribution : ",
    });
  });

  test("never more than 4, between 3 and 4 always", () => {
    const busy = {
      ...base,
      interviews: 1,
      followUpsDue: 2,
      preferencesSet: false,
    };
    expect(ids(busy)).toEqual([
      "matches",
      "interview",
      "follow-up",
      "preferences",
    ]);
    const calm = {
      ...base,
      improvedCv: true,
      cvScore: 90,
      goodMatches: 0,
      bestOffer: null,
    };
    expect(ids(calm)).toEqual(["matches", "question", "preferences"]);
    expect(pickStarters(calm)[0]!.hint).toBe("Triées par correspondance");
  });

  test("without a CV: deposit it first", () => {
    expect(ids({ ...base, hasCv: false })).toEqual([
      "cv-upload",
      "preferences",
      "search",
    ]);
  });

  test("the CV action only when there is something to improve", () => {
    expect(ids({ ...base, improvedCv: true, cvScore: 85 })).not.toContain(
      "cv-improve",
    );
    expect(
      pickStarters({ ...base }).find((s) => s.id === "cv-improve")?.hint,
    ).toBe("Score actuel : 62/100");
  });

  test("prompt starters are understood by the existing intents (no new AI call to choose them)", async () => {
    const { detectIntent } = await import("@/lib/agent/intents");
    const prompts = pickStarters({
      ...base,
      interviews: 1,
      followUpsDue: 1,
      hasCv: true,
    })
      .concat(pickStarters({ ...base, hasCv: false }))
      .filter((s) => s.kind === "prompt");
    expect(
      prompts.map((s) => s.kind === "prompt" && detectIntent(s.text)),
    ).toEqual(["interview", "follow_up", "search"]);
  });
});
