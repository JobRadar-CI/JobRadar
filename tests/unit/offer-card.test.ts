import { describe, expect, test } from "vitest";
import { hasSalary } from "@/lib/jobs/display";
import { isEarlyApplicant, shortReasons } from "@/lib/matching/highlights";
import type { MatchProfile } from "@/lib/matching/score";

const profile: MatchProfile = {
  headline: "Comptable",
  city: "Abidjan · Cocody",
  mobility: null,
  targetRoles: ["Comptable"],
  yearsExperience: 3,
  contracts: ["CDI"],
  skills: ["Excel", "Sage", "SYSCOHADA"],
};

const job = {
  city: "Abidjan · Plateau",
  skills: ["Sage", "Anglais"],
  salaryMin: null,
  salaryMax: null,
  contractType: "CDD",
};

describe("short reasons on a card", () => {
  test("only facts: one skill found, same city, no salary reason", () => {
    expect(shortReasons(profile, job).map((r) => r.text)).toEqual([
      "Compétence Sage trouvée",
      "Ville proche",
    ]);
  });

  test("several skills, same commune, wanted contract, salary stated: 3 at most", () => {
    const texts = shortReasons(profile, {
      city: "Abidjan · Cocody",
      skills: ["Sage", "Excel"],
      salaryMin: 300_000,
      salaryMax: null,
      contractType: "CDI",
    }).map((r) => r.text);
    expect(texts).toEqual([
      "2 compétences trouvées : Sage, Excel",
      "Dans ta commune",
      "CDI recherché",
    ]);
  });

  test("another city and no skill in common: nothing is made up", () => {
    expect(
      shortReasons(profile, { ...job, city: "Bouaké", skills: ["Soudure"] }),
    ).toEqual([]);
  });

  test("without a CV, only what the offer itself says", () => {
    expect(
      shortReasons(null, { ...job, salaryMax: 250_000 }).map((r) => r.text),
    ).toEqual(["Salaire indiqué"]);
  });

  test("a salary is shown only when the offer states one", () => {
    expect(hasSalary(null, null)).toBe(false);
    expect(hasSalary(0, 0)).toBe(false);
    expect(hasSalary(null, 200_000)).toBe(true);
  });
});

describe("Candidat précoce", () => {
  const now = new Date("2026-12-14T12:00:00Z");
  test("recent offer with few applicants", () => {
    expect(isEarlyApplicant("2026-12-13T12:00:00Z", 2, now)).toBe(true);
  });
  test("not when it is older than 3 days, crowded, or unknown", () => {
    expect(isEarlyApplicant("2026-12-10T12:00:00Z", 0, now)).toBe(false);
    expect(isEarlyApplicant("2026-12-14T08:00:00Z", 5, now)).toBe(false);
    expect(isEarlyApplicant("2026-12-14T08:00:00Z", null, now)).toBe(false);
    expect(isEarlyApplicant(null, 0, now)).toBe(false);
  });
});
