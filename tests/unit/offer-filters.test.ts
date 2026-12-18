import { describe, expect, it } from "vitest";
import { ENRICH_SECTORS } from "@/lib/jobs/enrich";
import { JOB_SECTORS } from "@/lib/jobs/sectors";
import {
  applyOfferFilters,
  parseOfferFilters,
  parseSort,
  sheetCount,
  type JobsQuery,
} from "@/lib/matching/offer-filters";
import { filterLabel, filtersHref } from "@/lib/matching/saved-filters";
import { alertMessage, isAlertDue } from "@/lib/notifications/plan";

/** Records the calls a Supabase query would receive. */
class FakeQuery implements JobsQuery<FakeQuery> {
  calls: string[] = [];
  private add(s: string) {
    this.calls.push(s);
    return this;
  }
  eq(c: string, v: string | boolean) {
    return this.add(`eq ${c} ${v}`);
  }
  gte(c: string, v: string) {
    return this.add(`gte ${c} ${v}`);
  }
  ilike(c: string, p: string) {
    return this.add(`ilike ${c} ${p}`);
  }
  or(f: string) {
    return this.add(`or ${f}`);
  }
  textSearch(c: string, q: string) {
    return this.add(`text ${c} ${q}`);
  }
}

describe("offer filters (M6)", () => {
  it("keeps each valid key and drops only the bad ones", () => {
    expect(
      parseOfferFilters({
        q: " comptable ",
        contrat: "CDI",
        salaire: "250000",
        mode: "remote",
        niveau: "junior",
        secteur: "Santé",
        suspectes: "masquer",
        recent: "30j",
        tri: "salaire",
        favoris: "1",
      }),
    ).toEqual({
      q: "comptable",
      contrat: "CDI",
      salaire: 250000,
      mode: "remote",
      niveau: "junior",
      secteur: "Santé",
      suspectes: "masquer",
      recent: "30j",
    });
    expect(
      parseOfferFilters({ contrat: "CDI", salaire: "-4", secteur: "Pirates" }),
    ).toEqual({ contrat: "CDI" });
    expect(parseSort("salaire")).toBe("salaire");
    expect(parseSort("n'importe")).toBe("pertinence");
    expect(sheetCount({ q: "x", salaire: 1, mode: "remote" })).toBe(2);
  });

  it("turns filters into query conditions", () => {
    const now = new Date("2026-12-18T12:00:00Z");
    const q = applyOfferFilters(
      new FakeQuery(),
      {
        ville: "Cocody%",
        recent: "24h",
        salaire: 300000,
        secteur: "Santé",
        suspectes: "masquer",
      },
      now,
    );
    expect(q.calls).toEqual([
      "ilike city %Cocody%",
      "gte published_at 2026-12-17T12:00:00.000Z",
      "or salary_min.gte.300000,salary_max.gte.300000",
      "eq category Santé",
      "eq is_suspicious false",
    ]);
  });

  it("names and links a saved search with the new filters", () => {
    const f = { q: "infirmier", mode: "remote" as const, salaire: 300000 };
    expect(filterLabel(f)).toBe("Infirmier, télétravail, dès 300 000 FCFA");
    expect(filtersHref(f)).toBe(
      "/offres?q=infirmier&salaire=300000&mode=remote",
    );
  });

  it("lists the same sectors as the enrichment", () => {
    expect([...JOB_SECTORS]).toEqual(ENRICH_SECTORS);
  });
});

describe("saved-search alerts (M6)", () => {
  const now = new Date("2026-12-18T12:15:00Z");
  const ago = (h: number) =>
    new Date(now.getTime() - h * 3_600_000).toISOString();

  it("is due by frequency", () => {
    expect(isAlertDue("off", null, now)).toBe(false);
    expect(isAlertDue("immediate", ago(1), now)).toBe(true);
    expect(isAlertDue("daily", ago(5), now)).toBe(false);
    expect(isAlertDue("daily", ago(23), now)).toBe(true);
    expect(isAlertDue("weekly", ago(24 * 6), now)).toBe(false);
    expect(isAlertDue("weekly", ago(24 * 7), now)).toBe(true);
    expect(isAlertDue("weekly", null, now)).toBe(true);
  });

  it("says how many offers arrived", () => {
    const m = alertMessage(
      "Comptable Abidjan",
      5,
      ["Comptable", "Aide-comptable", "Chef comptable", "Caissier"],
      "/offres?q=comptable",
    );
    expect(m.title).toBe("Alerte « Comptable Abidjan » : 5 nouvelles offres");
    expect(m.body).toBe(
      "Comptable · Aide-comptable · Chef comptable et d’autres",
    );
    expect(m.tag).toBe("alert");
    expect(alertMessage("X", 1, ["Seul"], "/offres").title).toBe(
      "Alerte « X » : 1 nouvelle offre",
    );
  });
});
