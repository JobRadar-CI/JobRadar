import { describe, expect, test } from "vitest";
import { needsRefresh, MIN_REFRESH_GAP_MS } from "@/lib/matching/freshness";
import { buildMatchProfile } from "@/lib/matching/profile";
import { commune, scoreMatch, type MatchJob } from "@/lib/matching/score";
import {
  initials,
  profileCompleteness,
  type CompletenessInput,
} from "@/lib/profile/completeness";
import {
  personalInfoSchema,
  searchPrefsInput,
  searchPrefsSchema,
} from "@/lib/validation/profile";
import { DEMO_PROFILE } from "@/lib/demo/data";

const form = (entries: [string, string][]) => {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
};

describe("search preferences validation", () => {
  test("reads the form, keeps up to 3 distinct roles and parses salaries", () => {
    const parsed = searchPrefsSchema.parse(
      searchPrefsInput(
        form([
          ["targetRole", "Comptable"],
          ["targetRole", "comptable"],
          ["targetRole", ""],
          ["targetRole", "Caissier"],
          ["contract", "CDI"],
          ["contract", "Stage"],
          ["city", " Abidjan · Yopougon "],
          ["mobility", "abidjan"],
          ["remoteOk", "on"],
          ["salaryMin", "150 000"],
          ["salaryMax", "250000 FCFA"],
          ["availability", "immediate"],
          ["education", "bac2"],
          ["yearsExperience", "3"],
        ]),
      ),
    );
    expect(parsed).toMatchObject({
      targetRoles: ["comptable", "Caissier"],
      contracts: ["CDI", "Stage"],
      city: "Abidjan · Yopougon",
      mobility: "abidjan",
      remoteOk: true,
      salaryMin: 150000,
      salaryMax: 250000,
      availability: "immediate",
      availableFrom: null,
      education: "bac2",
      yearsExperience: 3,
    });
  });

  test("empty answers mean not said", () => {
    const parsed = searchPrefsSchema.parse(searchPrefsInput(form([])));
    expect(parsed).toMatchObject({
      targetRoles: [],
      contracts: [],
      city: null,
      mobility: null,
      salaryMin: null,
      availability: null,
      education: null,
      yearsExperience: null,
    });
  });

  test("rejects a 4th role, an unknown choice, a reversed salary range and a missing date", () => {
    const bad = (entries: [string, string][]) =>
      searchPrefsSchema.safeParse(searchPrefsInput(form(entries))).success;
    expect(
      bad([
        ["targetRole", "a"],
        ["targetRole", "b"],
        ["targetRole", "c"],
        ["targetRole", "d"],
      ]),
    ).toBe(false);
    expect(bad([["mobility", "partout"]])).toBe(false);
    expect(bad([["contract", "Bénévolat"]])).toBe(false);
    expect(
      bad([
        ["salaryMin", "300000"],
        ["salaryMax", "100000"],
      ]),
    ).toBe(false);
    expect(bad([["availability", "date"]])).toBe(false);
    expect(bad([["salaryMin", "beaucoup"]])).toBe(false);
    expect(bad([["yearsExperience", "-2"]])).toBe(false);
  });

  test("the phone is stored in E.164, empty is allowed", () => {
    expect(
      personalInfoSchema.parse({
        fullName: "Aya Koné",
        phone: "07 08 12 34 56",
        city: "",
      }),
    ).toEqual({ fullName: "Aya Koné", phone: "+2250708123456", city: null });
    expect(
      personalInfoSchema.parse({
        fullName: "Aya Koné",
        phone: "",
        city: "Bouaké",
      }).phone,
    ).toBeNull();
    expect(
      personalInfoSchema.safeParse({
        fullName: "Aya",
        phone: "12345",
        city: "",
      }).success,
    ).toBe(false);
  });
});

const empty: CompletenessInput = {
  full_name: null,
  phone: null,
  city: null,
  mobility: null,
  target_roles: [],
  contract_types: [],
  salary_expectation_fcfa: null,
  salary_max_fcfa: null,
  availability: null,
  education_level: null,
  years_experience: null,
  hasCv: false,
};

describe("profile completeness", () => {
  test("ten items, 10 % each", () => {
    expect(profileCompleteness(empty).percent).toBe(0);
    expect(
      profileCompleteness({ ...empty, full_name: "Aya", hasCv: true }).percent,
    ).toBe(20);
    expect(profileCompleteness({ ...empty, city: "Abidjan" }).percent).toBe(0);
  });

  test("the demo account is 90 % complete (no phone)", () => {
    const result = profileCompleteness({ ...DEMO_PROFILE, hasCv: true });
    expect(result.percent).toBe(90);
    expect(result.missing.map((m) => m.key)).toEqual(["phone"]);
  });

  test("initials", () => {
    expect(initials("Aya Koné (démo)")).toBe("AK");
    expect(initials("koffi")).toBe("K");
    expect(initials("")).toBe("?");
  });
});

describe("match refresh after a change", () => {
  const now = Date.parse("2026-12-14T10:00:00Z");
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

  test("recomputes when preferences changed more than a minute after the last run", () => {
    expect(
      needsRefresh(
        {
          hasMatches: true,
          refreshedAt: iso(5 * 60_000),
          cvUpdatedAt: null,
          prefsUpdatedAt: iso(1000),
        },
        now,
      ),
    ).toBe(true);
  });

  test("waits when the last run is less than a minute old", () => {
    expect(
      needsRefresh(
        {
          hasMatches: true,
          refreshedAt: iso(MIN_REFRESH_GAP_MS - 5000),
          cvUpdatedAt: null,
          prefsUpdatedAt: iso(1000),
        },
        now,
      ),
    ).toBe(false);
  });

  test("nothing changed, recent run: no refresh; no matches or a day old: refresh", () => {
    expect(
      needsRefresh(
        {
          hasMatches: true,
          refreshedAt: iso(3_600_000),
          cvUpdatedAt: iso(7_200_000),
          prefsUpdatedAt: null,
        },
        now,
      ),
    ).toBe(false);
    expect(
      needsRefresh(
        {
          hasMatches: false,
          refreshedAt: iso(1000),
          cvUpdatedAt: null,
          prefsUpdatedAt: null,
        },
        now,
      ),
    ).toBe(true);
    expect(
      needsRefresh(
        {
          hasMatches: true,
          refreshedAt: iso(25 * 3_600_000),
          cvUpdatedAt: null,
          prefsUpdatedAt: null,
        },
        now,
      ),
    ).toBe(true);
  });
});

describe("preferences in the score", () => {
  const job: MatchJob = {
    title: "Comptable",
    city: "Bouaké",
    contractType: "CDD",
    experienceLevel: null,
    publishedAt: null,
    skills: [],
  };
  const base = buildMatchProfile(null, {
    city: "Abidjan · Cocody",
    mobility: "abidjan",
    targetRole: null,
    targetRoles: ["Comptable"],
    contracts: ["CDI"],
    yearsExperience: 3,
  });

  test("the profile city and mobility move the score", () => {
    const far = scoreMatch(base, job, 0.3);
    const moved = scoreMatch({ ...base, city: "Bouaké" }, job, 0.3);
    const mobile = scoreMatch({ ...base, mobility: "cote_ivoire" }, job, 0.3);
    expect(moved.parts.city).toBe(20);
    expect(mobile.parts.city).toBe(14);
    expect(far.parts.city).toBe(4);
    expect(moved.score).toBeGreaterThan(far.score);
  });

  test("the wanted contracts come from the profile", () => {
    expect(scoreMatch(base, job, 0.3).parts.contract).toBe(3);
    expect(
      scoreMatch({ ...base, contracts: ["CDD"] }, job, 0.3).parts.contract,
    ).toBe(10);
  });

  test("the first target role leads, the others are kept", () => {
    expect(base.headline).toBe("Comptable");
    expect(base.targetRoles).toEqual(["Comptable"]);
  });

  test("“ma commune” scores another Abidjan commune lower", () => {
    const yop = { ...job, city: "Abidjan · Yopougon" };
    expect(commune("Abidjan · Cocody")).toBe("cocody");
    expect(commune("Bouaké")).toBeNull();
    expect(
      scoreMatch({ ...base, mobility: "commune" }, yop, 0.3).parts.city,
    ).toBe(14);
    expect(scoreMatch(base, yop, 0.3).parts.city).toBe(20);
  });
});

describe("Radar button on profile forms", () => {
  test("hidden where the save button sits at the bottom", async () => {
    const { hideFab } = await import("@/lib/ui/fab");
    expect(hideFab("/profil/recherche")).toBe(true);
    expect(hideFab("/profil/informations")).toBe(true);
    expect(hideFab("/profil")).toBe(false);
  });
});
