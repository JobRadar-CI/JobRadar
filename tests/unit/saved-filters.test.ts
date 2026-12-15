import { describe, expect, test } from "vitest";
import {
  filterLabel,
  filterNameSchema,
  filtersHref,
  hasFilters,
  pickFilters,
} from "@/lib/matching/saved-filters";

describe("saved filters", () => {
  test("only the search filters are kept, and only valid values", () => {
    expect(
      pickFilters({
        q: " comptable ",
        ville: "Abidjan",
        contrat: "CDI",
        recent: "7j",
        tri: "recent",
        favoris: "1",
      }),
    ).toEqual({
      q: "comptable",
      ville: "Abidjan",
      contrat: "CDI",
      recent: "7j",
    });
    expect(pickFilters({ contrat: "N’importe quoi" })).toEqual({});
    expect(pickFilters({ q: "x".repeat(300) })).toEqual({});
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ ville: "Bouaké" })).toBe(true);
  });

  test("suggested name and link", () => {
    const f = { q: "comptable", ville: "Abidjan", contrat: "CDI" as const };
    expect(filterLabel(f)).toBe("Comptable, Abidjan, CDI");
    expect(filterLabel({ recent: "7j" })).toBe(
      "Moins de 7 jours".toLowerCase(),
    );
    expect(filtersHref(f)).toBe(
      "/offres?q=comptable&ville=Abidjan&contrat=CDI",
    );
    expect(filtersHref({})).toBe("/offres");
  });

  test("names: 1 to 40 characters", () => {
    expect(filterNameSchema.safeParse("  ").success).toBe(false);
    expect(filterNameSchema.safeParse("x".repeat(41)).success).toBe(false);
    expect(filterNameSchema.parse(" Mon filtre ")).toBe("Mon filtre");
  });
});
