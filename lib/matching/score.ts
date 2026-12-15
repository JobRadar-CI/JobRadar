import { normalize as fold } from "@/lib/cv/parse-text";
import type { ContractType, ExperienceLevel } from "@/lib/jobs/types";

/**
 * Match score out of 100 (CLAUDE.md §10): profile/offer similarity (50) + city or
 * mobility (20) + contract (10) + experience level (10) + freshness (10).
 * Each part produces short, concrete reasons shown to the user.
 */

export type MatchProfile = {
  headline: string | null;
  city: string | null;
  /** Mobility code from the profile (commune, abidjan, cote_ivoire, etranger). */
  mobility: string | null;
  /** Up to 3 job titles the user is looking for. */
  targetRoles: string[];
  yearsExperience: number | null;
  contracts: ContractType[];
  skills: string[];
};

export type MatchJob = {
  title: string;
  city: string | null;
  contractType: string | null;
  experienceLevel: string | null;
  publishedAt: Date | null;
  skills: string[];
};

export type MatchReason = { ok: boolean; text: string };

export type MatchResult = {
  score: number;
  parts: {
    similarity: number;
    city: number;
    contract: number;
    level: number;
    freshness: number;
  };
  reasons: MatchReason[];
};

/**
 * Cosine similarity → 0–50. Calibrated on the demo embedder: unrelated jobs sit
 * around 0.05, the same trade around 0.35+. To re-tune with a real embeddings provider.
 */
export const SIMILARITY_FLOOR = 0.06;
export const SIMILARITY_CEIL = 0.36;

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

const LEVEL_YEARS: Record<ExperienceLevel, [number, number]> = {
  debutant: [0, 1],
  junior: [0, 2],
  confirme: [3, 6],
  senior: [7, 60],
};

/** "Abidjan · Yopougon" → "abidjan"; "Yopougon, Abidjan" → "abidjan". */
export function baseCity(city: string | null): string | null {
  if (!city) return null;
  const n = fold(city);
  if (
    /\babidjan\b|cocody|plateau|yopougon|marcory|treichville|adjame|abobo|koumassi|port[- ]bouet|attecoube|riviera|angre|zone 4|vridi/.test(
      n,
    )
  ) {
    return "abidjan";
  }
  return n.split(/[·,;(]/)[0]!.trim() || null;
}

/** "Abidjan · Cocody" → "cocody"; "Yopougon" → "yopougon"; other cities → null. */
export function commune(city: string | null): string | null {
  if (!city || baseCity(city) !== "abidjan") return null;
  const last = fold(city.split(/[·,]/).pop() ?? "").trim();
  return last && last !== "abidjan" ? last : null;
}

/** Ready to work anywhere in the country (or abroad). Old free-text values kept working. */
const isMobile = (mobility: string | null) =>
  mobility === "cote_ivoire" ||
  mobility === "etranger" ||
  (!!mobility && /toute|partout|national|demenag|mobile/.test(fold(mobility)));

export const sameSkill = (a: string, b: string) => {
  const x = fold(a);
  const y = fold(b);
  return (
    x === y ||
    (x.length > 3 && y.includes(x)) ||
    (y.length > 3 && x.includes(y))
  );
};

function cityPart(
  profile: MatchProfile,
  job: MatchJob,
): [number, MatchReason | null] {
  const jobCity = job.city;
  if (jobCity && /teletravail/.test(fold(jobCity)))
    return [20, { ok: true, text: "Télétravail possible" }];
  const mine = baseCity(profile.city);
  const theirs = baseCity(jobCity);
  if (!mine || !theirs) return [10, null];
  const where = jobCity!.includes("·")
    ? jobCity!
        .split("·")
        .reverse()
        .map((s) => s.trim())
        .join(", ")
    : jobCity!;
  if (mine === theirs) {
    const myCommune = commune(profile.city);
    const theirCommune = commune(jobCity);
    if (
      profile.mobility === "commune" &&
      myCommune &&
      theirCommune &&
      myCommune !== theirCommune
    ) {
      return [14, { ok: false, text: `À ${where} : hors de ta commune` }];
    }
    return [20, { ok: true, text: `À ${where}, dans ta ville` }];
  }
  if (isMobile(profile.mobility)) {
    return [14, { ok: true, text: `À ${where} : tu es prêt(e) à bouger` }];
  }
  return [
    4,
    {
      ok: false,
      text: `À ${where}, loin de ${profile.city?.split(/[·,]/)[0]?.trim()}`,
    },
  ];
}

function contractPart(
  profile: MatchProfile,
  job: MatchJob,
): [number, MatchReason | null] {
  const contract = job.contractType as ContractType | null;
  if (!contract) return [5, null];
  if (profile.contracts.length) {
    return profile.contracts.includes(contract)
      ? [10, { ok: true, text: `${contract}, le contrat que tu cherches` }]
      : [
          3,
          {
            ok: false,
            text: `${contract} : ce n’est pas le contrat que tu cherches`,
          },
        ];
  }
  const experienced = (profile.yearsExperience ?? 0) >= 2;
  switch (contract) {
    case "CDI":
      return [10, { ok: true, text: "CDI, un poste stable" }];
    case "CDD":
      return [8, null];
    case "Stage":
    case "Alternance":
      return experienced
        ? [3, { ok: false, text: `${contract} : en dessous de ton expérience` }]
        : [8, null];
    default:
      return [6, null];
  }
}

function levelPart(
  profile: MatchProfile,
  job: MatchJob,
): [number, MatchReason | null] {
  const years = profile.yearsExperience;
  const level = job.experienceLevel as ExperienceLevel | null;
  if (years === null) return [5, null];
  if (!level || !(level in LEVEL_YEARS)) return [7, null];
  const [min, max] = LEVEL_YEARS[level];
  const mine = `${years} an${years > 1 ? "s" : ""} d’expérience`;
  if (years >= min && years <= max) {
    return [
      10,
      {
        ok: true,
        text:
          level === "debutant"
            ? "Débutants acceptés"
            : `${mine} : ton niveau correspond`,
      },
    ];
  }
  // More experience than asked still meets the requirement: no penalty and no
  // warning, so the reason never contradicts a high score.
  if (years > max)
    return [10, { ok: true, text: `${mine} : plus que l’expérience demandée` }];
  const missing = min - years;
  return missing <= 1
    ? [
        5,
        {
          ok: false,
          text: `${mine} pour ${min} demandés : mets en avant tes réalisations`,
        },
      ]
    : [1, { ok: false, text: `Expérience demandée : ${min} ans et plus` }];
}

function freshnessPart(job: MatchJob, now: Date): number {
  if (!job.publishedAt) return 3;
  const hours = (now.getTime() - job.publishedAt.getTime()) / 3_600_000;
  if (hours <= 24) return 10;
  if (hours <= 72) return 8;
  if (hours <= 24 * 7) return 6;
  if (hours <= 24 * 14) return 4;
  if (hours <= 24 * 30) return 2;
  return 0;
}

function skillReasons(profile: MatchProfile, job: MatchJob): MatchReason[] {
  if (!job.skills.length || !profile.skills.length) return [];
  const have = job.skills.filter((s) =>
    profile.skills.some((p) => sameSkill(p, s)),
  );
  const missing = job.skills.filter((s) => !have.includes(s));
  const reasons: MatchReason[] = [];
  if (have.length) {
    reasons.push({
      ok: true,
      text: `${have.length} compétence${have.length > 1 ? "s" : ""} sur ${job.skills.length} : ${have.slice(0, 4).join(", ")}`,
    });
  }
  if (missing.length) {
    reasons.push({
      ok: false,
      text: `${missing.slice(0, 2).join(" et ")} ${missing.length > 1 ? "demandés" : "demandé"} : un plus si tu l’as déjà fait`,
    });
  }
  return reasons;
}

export function scoreMatch(
  profile: MatchProfile,
  job: MatchJob,
  similarity: number,
  now = new Date(),
): MatchResult {
  const sim = Math.round(
    50 *
      clamp(
        (similarity - SIMILARITY_FLOOR) / (SIMILARITY_CEIL - SIMILARITY_FLOOR),
      ),
  );
  const [city, cityReason] = cityPart(profile, job);
  const [contract, contractReason] = contractPart(profile, job);
  const [level, levelReason] = levelPart(profile, job);
  const freshness = freshnessPart(job, now);
  const score = Math.round(
    clamp(sim + city + contract + level + freshness, 0, 100),
  );
  const reasons = [
    ...skillReasons(profile, job),
    levelReason,
    cityReason,
    contractReason,
  ].filter((r): r is MatchReason => r !== null);
  // Positive reasons first, then what to watch: the user reads the good news first.
  reasons.sort((a, b) => Number(b.ok) - Number(a.ok));
  return {
    score,
    parts: { similarity: sim, city, contract, level, freshness },
    reasons: reasons.slice(0, 5),
  };
}

export function verdictFor(score: number): string {
  if (score >= 85) return "Excellente correspondance";
  if (score >= 70) return "Bonne correspondance";
  if (score >= 50) return "Correspondance moyenne";
  return "Correspondance faible";
}
