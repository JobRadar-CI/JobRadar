import { describe, expect, it } from "vitest";
import {
  applySuggestions,
  rewriteDocument,
  toSuggestions,
} from "@/lib/cv/ai-rewrite";
import { emptyCvProfile, type CvProfile } from "@/lib/cv/schema";

const cv: CvProfile = {
  ...emptyCvProfile(),
  identity: {
    fullName: "Awa Koné",
    email: "awa@exemple.ci",
    phone: "+2250700000000",
    city: "Abidjan",
  },
  headline: "Vendeuse",
  experiences: [
    {
      title: "Vendeuse",
      company: "Boutique Exemple",
      city: null,
      start: "2021-01",
      end: "2023-01",
      current: false,
      bullets: ["Accueil de 40 clients", "Caisse"],
    },
  ],
};

const propose = (bullets: string[], summary: string | null = null) =>
  toSuggestions(
    cv,
    { headline: null, summary, experiences: [{ index: 0, bullets }] },
    "2026-12",
  );

describe("CV rewriting guardrails", () => {
  it("never sends the name, phone or e-mail", () => {
    const sent = rewriteDocument(cv);
    for (const secret of ["Awa", "awa@exemple.ci", "0700000000"])
      expect(sent).not.toContain(secret);
  });

  it("keeps a rewording", () => {
    expect(propose(["Accueil et conseil de 40 clients"])).toHaveLength(1);
  });

  it("drops an added figure or an added task", () => {
    expect(propose(["Accueil de 80 clients"])).toEqual([]);
    expect(propose(["Accueil", "Caisse", "Gestion du stock"])).toEqual([]);
    expect(
      propose(["Caisse"], "Vendeuse avec 7 ans d’expérience"),
    ).toHaveLength(1);
  });

  it("applies only what was accepted, and not over a later edit", () => {
    const [s] = propose(["Accueil de 40 clients", "Tenue de la caisse"]);
    expect(applySuggestions(cv, [s!]).experiences[0]!.bullets[1]).toBe(
      "Tenue de la caisse",
    );
    const edited = structuredClone(cv);
    edited.experiences[0]!.bullets = ["Autre"];
    expect(applySuggestions(edited, [s!]).experiences[0]!.bullets).toEqual([
      "Autre",
    ]);
  });
});
