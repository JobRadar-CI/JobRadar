import { describe, expect, it } from "vitest";
import { emptyCvProfile, type CvProfile } from "@/lib/cv/schema";
import { fallbackCatalog } from "@/lib/cv/templates/catalog";
import { recommendTemplates } from "@/lib/cv/templates/recommend";

const catalog = fallbackCatalog();

const worker = (title: string, start = "2018-01"): CvProfile => ({
  ...emptyCvProfile(),
  experiences: [
    {
      title,
      company: "Entreprise fictive",
      city: "Abidjan",
      start,
      end: null,
      current: true,
      bullets: [],
    },
  ],
});

const slugs = (profile: CvProfile, hasPass = false) =>
  recommendTemplates(profile, catalog, hasPass).map((s) => s.slug);

describe("template recommendation", () => {
  it("puts education first for someone without experience", () => {
    expect(slugs(emptyCvProfile())[0]).toBe("premier-emploi");
  });

  it("follows the job: tech, sales, finance", () => {
    expect(slugs(worker("Développeur web"), true)[0]).toBe("tech");
    expect(slugs(worker("Commercial terrain"))[0]).toBe("moderne");
    expect(slugs(worker("Comptable"), true)[0]).toBe("prestige");
  });

  it("offers at most one pass template to a free user", () => {
    for (const title of ["Développeur web", "Graphiste", "Comptable"]) {
      const list = recommendTemplates(worker(title), catalog, false);
      expect(list).toHaveLength(3);
      expect(list.filter((s) => s.locked).length).toBeLessThanOrEqual(1);
    }
  });

  it("never suggests a template that is not in the catalog", () => {
    const only = catalog.filter((t) => t.slug === "clair");
    expect(
      recommendTemplates(worker("Graphiste"), only, false).map((s) => s.slug),
    ).toEqual(["clair"]);
  });
});
